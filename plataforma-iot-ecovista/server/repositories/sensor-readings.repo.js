const { query } = require('../database');

async function getReadingsBySensor(sensorId, { startDate, endDate, limit = 500 } = {}) {
  const params = [sensorId];
  let sql = `SELECT id, sensor_id, value, timestamp FROM sensor_readings WHERE sensor_id = $1`;
  if (startDate) {
    params.push(startDate);
    sql += ` AND timestamp >= $${params.length}`;
  }
  if (endDate) {
    params.push(endDate);
    sql += ` AND timestamp <= $${params.length}`;
  }
  sql += ` ORDER BY timestamp DESC LIMIT $${params.length + 1}`;
  params.push(limit);
  const res = await query(sql, params);
  return res.rows;
}

async function getDailyAggregates(days = 30) {
  const res = await query(
    `SELECT DATE(timestamp) as day, sensor_id,
            SUM(value) as total_value
     FROM sensor_readings
     WHERE timestamp >= NOW() - ($1 || ' days')::interval
     GROUP BY DATE(timestamp), sensor_id
     ORDER BY day DESC`,
    [String(days)]
  );
  return res.rows;
}

async function insertReading(sensorId, value, timestamp = new Date()) {
  const res = await query(
    `INSERT INTO sensor_readings (sensor_id, value, timestamp) VALUES ($1, $2, $3) RETURNING *`,
    [sensorId, value, timestamp]
  );
  return res.rows[0];
}

module.exports = {
  getReadingsBySensor,
  getDailyAggregates,
  insertReading,
};
