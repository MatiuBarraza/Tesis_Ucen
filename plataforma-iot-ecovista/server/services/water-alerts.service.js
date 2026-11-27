/**
 * Detección de alertas de agua (fugas, consumo alto)
 */
const { query } = require('../database');
const { getMeterSensors } = require('../utils/meter-sensors.util');

const NIGHT_HOURS = [22, 23, 0, 1, 2, 3, 4, 5];
const HIGH_CONSUMPTION_MULTIPLIER = 2.0;

async function alertExistsToday(sensorId, type) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const r = await query(
    `SELECT id FROM water_alerts
     WHERE sensor_id = $1 AND type = $2 AND triggered_at >= $3
     LIMIT 1`,
    [sensorId, type, today]
  );
  return r.rows.length > 0;
}

async function detectLeakAlert(waterSensor) {
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);

  let nightTotal = 0;
  let nightHoursWithFlow = 0;

  for (const hour of NIGHT_HOURS) {
    const hStart = new Date(start);
    if (hour >= 22) hStart.setDate(hStart.getDate() - (now.getHours() < 6 ? 1 : 0));
    hStart.setHours(hour, 0, 0, 0);
    const hEnd = new Date(hStart);
    hEnd.setHours(hStart.getHours() + 1, 0, 0, 0);

    const r = await query(
      `SELECT COALESCE(SUM(value), 0) as total FROM sensor_readings
       WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp < $3`,
      [waterSensor.id, hStart, hEnd]
    );
    const val = parseFloat(r.rows[0]?.total || 0);
    if (val > 0) {
      nightTotal += val;
      nightHoursWithFlow += 1;
    }
  }

  if (nightHoursWithFlow >= 4 && nightTotal > 5) {
    if (await alertExistsToday(waterSensor.id, 'fuga')) return null;
    const ins = await query(
      `INSERT INTO water_alerts (sensor_id, type, threshold_value, observed_value)
       VALUES ($1, 'fuga', $2, $3) RETURNING id`,
      [waterSensor.id, 5, Math.round(nightTotal * 100) / 100]
    );
    return { type: 'fuga', id: ins.rows[0].id };
  }
  return null;
}

async function detectHighConsumptionAlert(waterSensor) {
  const now = new Date();
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);

  const todayR = await query(
    `SELECT COALESCE(SUM(value), 0) as total FROM sensor_readings
     WHERE sensor_id = $1 AND timestamp >= $2`,
    [waterSensor.id, todayStart]
  );
  const todayTotal = parseFloat(todayR.rows[0]?.total || 0);
  if (todayTotal <= 0) return null;

  const weekStart = new Date(todayStart);
  weekStart.setDate(weekStart.getDate() - 7);

  const avgR = await query(
    `SELECT COALESCE(AVG(daily_total), 0) as avg FROM (
       SELECT DATE_TRUNC('day', timestamp)::date as day, SUM(value) as daily_total
       FROM sensor_readings
       WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp < $3
       GROUP BY 1
     ) sub`,
    [waterSensor.id, weekStart, todayStart]
  );
  const avgDaily = parseFloat(avgR.rows[0]?.avg || 0);
  if (avgDaily <= 0) return null;

  if (todayTotal > avgDaily * HIGH_CONSUMPTION_MULTIPLIER) {
    if (await alertExistsToday(waterSensor.id, 'consumo_alto')) return null;
    const ins = await query(
      `INSERT INTO water_alerts (sensor_id, type, threshold_value, observed_value)
       VALUES ($1, 'consumo_alto', $2, $3) RETURNING id`,
      [waterSensor.id, Math.round(avgDaily * HIGH_CONSUMPTION_MULTIPLIER * 100) / 100, Math.round(todayTotal * 100) / 100]
    );
    return { type: 'consumo_alto', id: ins.rows[0].id };
  }
  return null;
}

async function runWaterAlertDetection() {
  const { water: waterSensor, hasWater } = await getMeterSensors();
  if (!hasWater || !waterSensor) return { detected: 0, alerts: [] };

  const detected = [];
  try {
    const leak = await detectLeakAlert(waterSensor);
    if (leak) detected.push(leak);
    const high = await detectHighConsumptionAlert(waterSensor);
    if (high) detected.push(high);
  } catch (err) {
    if (err.code === '42P01') return { detected: 0, alerts: [], skipped: true };
    throw err;
  }
  return { detected: detected.length, alerts: detected };
}

async function listWaterAlerts({ acknowledged, type, limit = 50 } = {}) {
  let sql = `
    SELECT wa.*, s.name as sensor_name, s.location
    FROM water_alerts wa
    LEFT JOIN sensors s ON wa.sensor_id = s.id
    WHERE 1=1`;
  const params = [];
  let i = 1;
  if (acknowledged === 'true') {
    sql += ` AND wa.acknowledged = true`;
  } else if (acknowledged === 'false') {
    sql += ` AND wa.acknowledged = false`;
  }
  if (type) {
    sql += ` AND wa.type = $${i++}`;
    params.push(type);
  }
  sql += ` ORDER BY wa.triggered_at DESC LIMIT $${i}`;
  params.push(parseInt(limit, 10) || 50);
  const r = await query(sql, params);
  return r.rows;
}

async function acknowledgeWaterAlert(id) {
  const r = await query(
    `UPDATE water_alerts SET acknowledged = true WHERE id = $1 RETURNING *`,
    [id]
  );
  return r.rows[0] || null;
}

async function countUnacknowledged() {
  try {
    const r = await query(
      `SELECT COUNT(*)::int as count FROM water_alerts WHERE acknowledged = false`
    );
    return r.rows[0]?.count || 0;
  } catch (err) {
    if (err.code === '42P01') return 0;
    throw err;
  }
}

module.exports = {
  runWaterAlertDetection,
  listWaterAlerts,
  acknowledgeWaterAlert,
  countUnacknowledged,
};
