const { forecastSensorConsumption } = require('../services/forecast.service');
const { detectConsumptionAnomalies } = require('../services/anomaly-detection.service');
const readingsRepo = require('../repositories/sensor-readings.repo');
const { computeSustainabilitySnapshot } = require('../services/dashboard-insights.service');
const { query } = require('../database');

const { getMeterSensors } = require('../utils/meter-sensors.util');

async function resolveSensorId(req) {
  const explicit = parseInt(req.params.sensorId || req.query.sensorId, 10);
  if (Number.isFinite(explicit) && explicit > 0) return explicit;

  const type = req.query.type;
  const { electricity, water } = await getMeterSensors();
  if (type === 'electricity' && electricity) return electricity.id;
  if (type === 'water' && water) return water.id;
  return null;
}

async function getForecast(req, res, next) {
  try {
    const sensorId = await resolveSensorId(req);
    const days = parseInt(req.query.days, 10) || 30;
    const horizon = parseInt(req.query.horizon, 10) || 7;
    if (!sensorId) {
      return res.status(400).json({ success: false, message: 'sensorId or type (electricity|water) required' });
    }
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - days);
    const readings = await readingsRepo.getReadingsBySensor(sensorId, {
      startDate: start.toISOString(),
      endDate: end.toISOString(),
      limit: 500,
    });
    const result = await forecastSensorConsumption(readings, horizon);
    res.json({ success: true, sensorId, ...result });
  } catch (err) {
    next(err);
  }
}

async function getAnomalies(req, res, next) {
  try {
    const sensorId = await resolveSensorId(req);
    const days = parseInt(req.query.days, 10) || 14;
    if (!sensorId) {
      return res.status(400).json({ success: false, message: 'sensorId or type (electricity|water) required' });
    }
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - days);
    const readings = await readingsRepo.getReadingsBySensor(sensorId, {
      startDate: start.toISOString(),
      endDate: end.toISOString(),
    });
    const result = await detectConsumptionAnomalies(readings);
    res.json({ success: true, sensorId, ...result });
  } catch (err) {
    next(err);
  }
}

async function getInsights(req, res, next) {
  try {
    const snapshot = await computeSustainabilitySnapshot();
    const tips = [];
    if (snapshot?.ytdCo2eKg > 100) tips.push('El consumo eléctrico supera el promedio semanal. Considera revisar equipos en standby.');
    if (snapshot?.progressPercent > 80) tips.push('Te acercas a la meta anual de CO2e. Revisa oportunidades de ahorro.');
    if (tips.length === 0) tips.push('Tu consumo está dentro de rangos normales. ¡Buen trabajo!');
    res.json({ success: true, snapshot, insights: tips, sustainabilityScore: snapshot?.progressPercent != null ? Math.max(0, 100 - snapshot.progressPercent) : 72 });
  } catch (err) {
    next(err);
  }
}

async function getBenchmarkExtended(req, res, next) {
  try {
    const sectorAvg = { electricity_kwh: 320, water_liters: 4500 };
    const site = await query(
      `SELECT SUM(CASE WHEN s.type='electricity' THEN sr.value ELSE 0 END) as kwh,
              SUM(CASE WHEN s.type='water_gray' THEN sr.value ELSE 0 END) as water
       FROM sensor_readings sr JOIN sensors s ON s.id = sr.sensor_id
       WHERE sr.timestamp >= NOW() - INTERVAL '30 days'`
    );
    const row = site.rows[0] || {};
    res.json({
      success: true,
      site: { electricity_kwh: parseFloat(row.kwh) || 0, water_liters: parseFloat(row.water) || 0 },
      sector: sectorAvg,
      comparison: {
        electricity_pct: sectorAvg.electricity_kwh
          ? Math.round(((parseFloat(row.kwh) || 0) / sectorAvg.electricity_kwh - 1) * 100)
          : 0,
        water_pct: sectorAvg.water_liters
          ? Math.round(((parseFloat(row.water) || 0) / sectorAvg.water_liters - 1) * 100)
          : 0,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getForecast, getAnomalies, getInsights, getBenchmarkExtended };
