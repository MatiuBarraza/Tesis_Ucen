/**
 * Resuelve sensores de medición activos (electricidad / agua).
 */
const { query } = require('../database');

async function getMeterSensors() {
  const sensorsResult = await query(
    `SELECT id, type, last_meter_reading FROM sensors WHERE type IN ('electricity', 'water_gray') AND is_active = true`
  );
  const electricity = sensorsResult.rows.find((s) => s.type === 'electricity') || null;
  const water = sensorsResult.rows.find((s) => s.type === 'water_gray') || null;
  return {
    electricity,
    water,
    hasElectricity: Boolean(electricity),
    hasWater: Boolean(water),
  };
}

module.exports = { getMeterSensors };
