/**
 * Sustentabilidad — resumen y metas a partir de sensor_readings (PostgreSQL)
 */
const { query } = require('../database');
const { getMeterSensors } = require('../utils/meter-sensors.util');

const LITERS_PER_M3 = 1000;

const getEmissionFactors = () => ({
  co2Electricity: parseFloat(String(process.env.CO2_FACTOR_ELECTRICITY || '0.4')),
  co2Water: parseFloat(String(process.env.CO2_FACTOR_WATER_M3 || '0.344'))
});

const parseISODate = (s) => {
  if (!s) return null;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
};

/**
 * GET /api/sustainability/summary?from=YYYY-MM-DD&to=YYYY-MM-DD
 */
const getSummary = async (req, res, next) => {
  try {
    const { from, to } = req.query;
    const now = new Date();
    const toDate = parseISODate(to) || now;
    const fromDate = parseISODate(from) || new Date(toDate.getTime() - 30 * 24 * 60 * 60 * 1000);
    fromDate.setHours(0, 0, 0, 0);
    toDate.setHours(23, 59, 59, 999);

    const { co2Electricity, co2Water } = getEmissionFactors();

    const { electricity: electricitySensor, water: waterSensor, hasElectricity, hasWater } =
      await getMeterSensors();

    let totalKwh = 0;
    if (electricitySensor) {
      const elecSum = await query(
        `SELECT COALESCE(SUM(value), 0) AS total FROM sensor_readings
       WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp <= $3`,
        [electricitySensor.id, fromDate, toDate]
      );
      totalKwh = parseFloat(String(elecSum.rows[0]?.total || 0));
    }

    let totalWaterLiters = 0;
    if (waterSensor) {
      const w = await query(
        `SELECT COALESCE(SUM(value), 0) AS total FROM sensor_readings
         WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp <= $3`,
        [waterSensor.id, fromDate, toDate]
      );
      totalWaterLiters = parseFloat(String(w.rows[0]?.total || 0));
    }

    const waterM3 = totalWaterLiters / LITERS_PER_M3;
    const co2Elec = totalKwh * co2Electricity;
    const co2Wat = waterM3 * co2Water;
    const totalCO2e = co2Elec + co2Wat;

    const periodMs = toDate - fromDate;
    const prevTo = new Date(fromDate.getTime() - 1);
    const prevFrom = new Date(fromDate.getTime() - periodMs);
    let prevKwh = 0;
    if (electricitySensor) {
      const prevElec = await query(
        `SELECT COALESCE(SUM(value), 0) AS total FROM sensor_readings
       WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp < $3`,
        [electricitySensor.id, prevFrom, fromDate]
      );
      prevKwh = parseFloat(String(prevElec.rows[0]?.total || 0));
    }
    let prevWaterL = 0;
    if (waterSensor) {
      const pw = await query(
        `SELECT COALESCE(SUM(value), 0) AS total FROM sensor_readings
         WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp < $3`,
        [waterSensor.id, prevFrom, fromDate]
      );
      prevWaterL = parseFloat(String(pw.rows[0]?.total || 0));
    }
    const prevCo2 =
      prevKwh * co2Electricity + (prevWaterL / LITERS_PER_M3) * co2Water;
    const changePercent =
      prevCo2 > 0 ? Math.round((10000 * (totalCO2e - prevCo2)) / prevCo2) / 100 : 0;

    const year = toDate.getFullYear();
    let target = null;
    try {
      const targetRow = await query(
        `SELECT year, target_co2e_kg_per_year, baseline_electricity_kwh_per_year FROM site_sustainability_targets
         WHERE year = $1 LIMIT 1`,
        [year]
      );
      target = targetRow.rows[0] || null;
    } catch (e) {
      if (e.code !== '42P01') throw e;
    }

    const yStart = new Date(year, 0, 1, 0, 0, 0, 0);
    let ytdKwh = 0;
    if (electricitySensor) {
      const ytdElec = await query(
        `SELECT COALESCE(SUM(value), 0) AS total FROM sensor_readings
       WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp <= $3`,
        [electricitySensor.id, yStart, toDate]
      );
      ytdKwh = parseFloat(String(ytdElec.rows[0]?.total || 0));
    }
    let ytdWater = 0;
    if (waterSensor) {
      const yw = await query(
        `SELECT COALESCE(SUM(value), 0) AS total FROM sensor_readings
         WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp <= $3`,
        [waterSensor.id, yStart, toDate]
      );
      ytdWater = parseFloat(String(yw.rows[0]?.total || 0));
    }
    const ytdCo2e =
      ytdKwh * co2Electricity + (ytdWater / LITERS_PER_M3) * co2Water;

    const yearProgress = target?.target_co2e_kg_per_year
      ? Math.min(
          100,
          Math.round(
            (10000 * ytdCo2e) / parseFloat(String(target.target_co2e_kg_per_year))
          ) / 100
        )
      : null;

    const series = await query(
      `SELECT DATE_TRUNC('day', sr.timestamp)::date AS day,
              SUM(CASE WHEN s.type = 'electricity' THEN sr.value ELSE 0 END) AS kwh,
              SUM(CASE WHEN s.type = 'water_gray' THEN sr.value ELSE 0 END) AS water_liters
       FROM sensor_readings sr
       JOIN sensors s ON s.id = sr.sensor_id
       WHERE s.type IN ('electricity', 'water_gray')
         AND sr.timestamp >= $1 AND sr.timestamp <= $2
       GROUP BY 1
       ORDER BY 1`,
      [fromDate, toDate]
    );

    res.json({
      from: fromDate.toISOString(),
      to: toDate.toISOString(),
      hasElectricitySensor: hasElectricity,
      hasWaterSensor: hasWater,
      totalCO2eKg: Math.round(totalCO2e * 100) / 100,
      totalKwh: hasElectricity ? Math.round(totalKwh * 100) / 100 : null,
      totalWaterLiters: hasWater ? Math.round(totalWaterLiters * 100) / 100 : null,
      breakdown: {
        electricityCo2eKg: Math.round(co2Elec * 100) / 100,
        waterCo2eKg: Math.round(co2Wat * 100) / 100
      },
      emissionFactors: { co2KgPerKwh: co2Electricity, co2KgPerM3Water: co2Water },
      changePercentVsPrevious: changePercent,
      ytd: {
        year,
        kwh: Math.round(ytdKwh * 100) / 100,
        waterLiters: Math.round(ytdWater * 100) / 100,
        co2eKg: Math.round(ytdCo2e * 100) / 100
      },
      annualTarget: target
        ? {
            year: target.year,
            targetCo2eKg: target.target_co2e_kg_per_year
              ? parseFloat(String(target.target_co2e_kg_per_year))
              : null,
            baselineKwh: target.baseline_electricity_kwh_per_year
              ? parseFloat(String(target.baseline_electricity_kwh_per_year))
              : null,
            progressPercent: yearProgress
          }
        : null,
      dailySeries: series.rows.map((r) => ({
        day: r.day,
        kwh: parseFloat(String(r.kwh || 0)),
        waterLiters: parseFloat(String(r.water_liters || 0))
      }))
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getSummary };
