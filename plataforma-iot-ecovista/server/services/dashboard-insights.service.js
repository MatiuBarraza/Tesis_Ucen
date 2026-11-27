/**
 * Insights, alertas y agregados para dashboard profesional
 */
const { query } = require('../database');
const { getMeterSensors } = require('../utils/meter-sensors.util');
const automation = require('../config/automation');
const { resolveSensorOnline } = require('../utils/electricity-online-sync.util');

function buildInsightsFromDeltas(deltaPercent) {
  const insights = [];
  const dE = deltaPercent?.electricity;
  const dW = deltaPercent?.water;
  if (dE != null && dE > 10) {
    insights.push('El consumo eléctrico del período superó al tramo anterior en más del 10%.');
  }
  if (dE != null && dE < -10) {
    insights.push('El consumo eléctrico bajó más del 10% frente al tramo anterior — posible ahorro o menor actividad.');
  }
  if (dW != null && dW > 10) {
    insights.push('El agua (aguas grises) registró un aumento notable vs el período previo.');
  }
  if (dW != null && dW < -10) {
    insights.push('Uso de agua menor al tramo previo; conviene verificar medición o hábitos.');
  }
  if (insights.length === 0) {
    insights.push('Consumos dentro de una variación moderada frente al tramo inmediatamente anterior.');
  }
  return insights;
}

async function computeSavingsSnapshot(periodDays = 30) {
  const days = Math.min(Math.max(1, periodDays), 365);
  const { electricity: electricitySensor, water: waterSensor, hasElectricity, hasWater } =
    await getMeterSensors();

  const now = new Date();
  const startCurrent = new Date(now);
  startCurrent.setDate(startCurrent.getDate() - days);
  startCurrent.setHours(0, 0, 0, 0);
  const startPrevious = new Date(startCurrent);
  startPrevious.setDate(startPrevious.getDate() - days);

  const sumBetween = async (sensorId, from, toExclusive) => {
    if (!sensorId) return 0;
    const r = await query(
      `SELECT COALESCE(SUM(value), 0) AS total FROM sensor_readings
       WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp < $3`,
      [sensorId, from, toExclusive]
    );
    return parseFloat(r.rows[0]?.total || 0);
  };

  const currentKwh = await sumBetween(electricitySensor?.id, startCurrent, now);
  const previousKwh = await sumBetween(electricitySensor?.id, startPrevious, startCurrent);
  const currWater = await sumBetween(waterSensor?.id, startCurrent, now);
  const prevWater = await sumBetween(waterSensor?.id, startPrevious, startCurrent);

  const deltaPct = (cur, prev) => {
    if (prev == null || prev === 0) return null;
    return Math.round(((cur - prev) / prev) * 1000) / 10;
  };

  const changePercent = {
    electricity: deltaPct(currentKwh, previousKwh),
    water: deltaPct(currWater, prevWater),
  };

  return {
    periodDays: days,
    hasElectricitySensor: hasElectricity,
    hasWaterSensor: hasWater,
    currentPeriod: {
      electricity: hasElectricity ? Math.round(currentKwh * 100) / 100 : null,
      water: hasWater ? Math.round(currWater) : null,
    },
    previousPeriod: {
      electricity: hasElectricity ? Math.round(previousKwh * 100) / 100 : null,
      water: hasWater ? Math.round(prevWater) : null,
    },
    savings: {
      electricity: Math.round(Math.max(0, previousKwh - currentKwh) * 100) / 100,
      water: Math.round(Math.max(0, prevWater - currWater)),
    },
    changePercent,
    comparison: {
      current: {
        totalElectricity: Math.round(currentKwh),
        totalWater: Math.round(currWater),
      },
      previous: {
        totalElectricity: Math.round(previousKwh),
        totalWater: Math.round(prevWater),
      },
      deltaPercent: changePercent,
    },
  };
}

async function computeAlertSummary() {
  const thresholdsResult = await query(`
    SELECT at.*, s.name AS sensor_name, s.type AS sensor_type
    FROM alert_thresholds at
    LEFT JOIN sensors s ON at.sensor_id = s.id
    WHERE at.is_active = true
  `);

  const historyResult = await query(`
    SELECT ah.*, s.name AS sensor_name, s.type AS sensor_type
    FROM alert_history ah
    LEFT JOIN sensors s ON ah.sensor_id = s.id
    ORDER BY ah.triggered_at DESC
    LIMIT 3
  `);

  const now = new Date();
  const meters = [];

  for (const th of thresholdsResult.rows) {
    if (!th.sensor_id) continue;
    let startDate = new Date(now);
    startDate.setHours(0, 0, 0, 0);
    if (th.threshold_type === 'weekly') {
      startDate = new Date(now);
      startDate.setDate(startDate.getDate() - 7);
    } else if (th.threshold_type === 'monthly') {
      startDate = new Date(now);
      startDate.setMonth(startDate.getMonth() - 1);
    }
    const sumResult = await query(
      `SELECT COALESCE(SUM(value), 0) AS total FROM sensor_readings
       WHERE sensor_id = $1 AND timestamp >= $2`,
      [th.sensor_id, startDate]
    );
    const currentValue = parseFloat(sumResult.rows[0]?.total || 0);
    const limitVal = parseFloat(th.value_limit);
    if (limitVal > 0) {
      meters.push({
        sensorId: th.sensor_id,
        sensorName: th.sensor_name,
        sensorType: th.sensor_type,
        thresholdType: th.threshold_type,
        currentValue: Math.round(currentValue * 100) / 100,
        limitValue: limitVal,
        percentOfLimit: Math.round((currentValue / limitVal) * 1000) / 10,
      });
    }
  }

  let sensorsOnline = 0;
  let sensorsTotal = 0;
  let activeAlerts = 0;

  try {
    const loraSensors = await query(`
      SELECT type, is_active, lora_last_seen_at
      FROM sensors
      WHERE is_active = true AND dev_eui IS NOT NULL
    `);
    sensorsTotal = loraSensors.rows.length;
    sensorsOnline = loraSensors.rows.filter((row) => resolveSensorOnline(row)).length;
  } catch (e) {
    if (e.code !== '42P01') throw e;
  }

  try {
    const alerts = await query(
      `SELECT COUNT(*)::int AS count FROM water_alerts WHERE acknowledged = false`
    );
    activeAlerts = alerts.rows[0]?.count || 0;
  } catch (e) {
    if (e.code !== '42P01') throw e;
  }

  return {
    recentAlerts: historyResult.rows.map((r) => ({
      id: r.id,
      sensorName: r.sensor_name,
      sensorType: r.sensor_type,
      valueObserved: parseFloat(r.value_observed),
      limitValue: parseFloat(r.limit_value),
      triggeredAt: r.triggered_at,
    })),
    meters,
    thresholds: thresholdsResult.rows,
    sensorsOnline,
    sensorsTotal,
    onlineCount: sensorsOnline,
    totalSensors: sensorsTotal,
    activeAlerts,
  };
}

async function computeBenchmarkSummary(periodDays = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - periodDays);
  startDate.setHours(0, 0, 0, 0);

  const result = await query(`
    SELECT s.location, s.type, COALESCE(SUM(sr.value), 0) AS total
    FROM sensors s
    LEFT JOIN sensor_readings sr ON sr.sensor_id = s.id AND sr.timestamp >= $1
    WHERE s.is_active = true AND s.type IN ('electricity', 'water_gray')
    GROUP BY s.location, s.type
  `, [startDate]);

  const byLocation = {};
  result.rows.forEach((r) => {
    const loc = r.location || 'Sin ubicación';
    if (!byLocation[loc]) {
      byLocation[loc] = { location: loc, electricity: 0, water: 0 };
    }
    if (r.type === 'electricity') byLocation[loc].electricity = parseFloat(r.total);
    else if (r.type === 'water_gray') byLocation[loc].water = parseFloat(r.total);
  });

  const locations = Object.values(byLocation);
  const avgElec =
    locations.length > 0
      ? locations.reduce((a, b) => a + b.electricity, 0) / locations.length
      : 0;
  const avgWater =
    locations.length > 0 ? locations.reduce((a, b) => a + b.water, 0) / locations.length : 0;

  return {
    periodDays,
    locations,
    averages: { electricity: Math.round(avgElec * 100) / 100, water: Math.round(avgWater) },
  };
}

async function computeSustainabilitySnapshot() {
  const co2Electricity = parseFloat(String(process.env.CO2_FACTOR_ELECTRICITY || '0.4'));
  const co2Water = parseFloat(String(process.env.CO2_FACTOR_WATER_M3 || '0.344'));
  const { electricity: electricitySensor, water: waterSensor } = await getMeterSensors();

  const year = new Date().getFullYear();
  const yStart = new Date(year, 0, 1, 0, 0, 0, 0);
  const now = new Date();

  let ytdKwh = 0;
  let ytdWater = 0;
  if (electricitySensor) {
    const r = await query(
      `SELECT COALESCE(SUM(value), 0) AS total FROM sensor_readings
       WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp <= $3`,
      [electricitySensor.id, yStart, now]
    );
    ytdKwh = parseFloat(r.rows[0]?.total || 0);
  }
  if (waterSensor) {
    const r = await query(
      `SELECT COALESCE(SUM(value), 0) AS total FROM sensor_readings
       WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp <= $3`,
      [waterSensor.id, yStart, now]
    );
    ytdWater = parseFloat(r.rows[0]?.total || 0);
  }

  const ytdCo2e = ytdKwh * co2Electricity + (ytdWater / 1000) * co2Water;

  let target = null;
  try {
    const targetRow = await query(
      `SELECT year, target_co2e_kg_per_year FROM site_sustainability_targets WHERE year = $1 LIMIT 1`,
      [year]
    );
    target = targetRow.rows[0] || null;
  } catch (e) {
    if (e.code !== '42P01') throw e;
  }

  const targetKg = target?.target_co2e_kg_per_year
    ? parseFloat(String(target.target_co2e_kg_per_year))
    : null;
  const progressPercent =
    targetKg && targetKg > 0
      ? Math.min(100, Math.round((ytdCo2e / targetKg) * 1000) / 10)
      : null;

  const ytdCo2eKg = Math.round(ytdCo2e * 100) / 100;

  return {
    year,
    ytdCo2eKg,
    totalCO2eKg: ytdCo2eKg,
    ytd: { co2eKg: ytdCo2eKg },
    targetCo2eKg: targetKg,
    progressPercent,
  };
}

module.exports = {
  buildInsightsFromDeltas,
  computeSavingsSnapshot,
  computeAlertSummary,
  computeBenchmarkSummary,
  computeSustainabilitySnapshot,
};
