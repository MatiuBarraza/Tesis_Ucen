/**
 * Construye filas de registros detallados a partir de lecturas individuales (sin agregar por día/hora).
 */
const { query } = require('../database');

const DISPLAY_TZ = 'America/Santiago';

function formatDisplayValue(reading, hasSensor, { asWaterM3 = false } = {}) {
  if (!hasSensor || reading == null) return null;
  // Mostrar delta de consumo (value), nunca el contador acumulado del medidor
  const total = reading.value;
  if (total == null || Number.isNaN(Number(total))) return null;
  const n = Number(total);
  return asWaterM3 ? (n / 1000).toFixed(2) : n.toFixed(2);
}

function formatReadingRow(ts, electricity, water, hasElectricity, hasWater) {
  const date = ts.toLocaleDateString('en-CA', { timeZone: DISPLAY_TZ });
  const time = ts.toLocaleTimeString('es-CL', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: DISPLAY_TZ,
  });

  return {
    date,
    time,
    timestamp: ts.toISOString(),
    electricity: formatDisplayValue(electricity, hasElectricity),
    water: formatDisplayValue(water, hasWater, { asWaterM3: true }),
  };
}

async function fetchSensorReadings(sensorId, startDate, endDate) {
  if (!sensorId) return [];
  const result = await query(
    `SELECT value, meter_reading, timestamp
     FROM sensor_readings
     WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp <= $3
     ORDER BY timestamp DESC`,
    [sensorId, startDate, endDate]
  );
  return result.rows;
}

/**
 * @param {object} opts
 * @param {number|null} opts.electricityId
 * @param {number|null} opts.waterId
 * @param {Date} opts.startDate
 * @param {Date} opts.endDate
 * @param {boolean} opts.hasElectricity
 * @param {boolean} opts.hasWater
 * @param {number} [opts.limit]
 */
async function buildIndividualDetailedReadings({
  electricityId,
  waterId,
  startDate,
  endDate,
  hasElectricity,
  hasWater,
  limit,
}) {
  const [elecRows, watRows] = await Promise.all([
    fetchSensorReadings(electricityId, startDate, endDate),
    fetchSensorReadings(waterId, startDate, endDate),
  ]);

  const byTs = new Map();

  const toReading = (row) => ({
    value: row.value != null ? parseFloat(row.value) : null,
    meterReading: row.meter_reading != null ? parseFloat(row.meter_reading) : null,
  });

  for (const row of elecRows) {
    const key = row.timestamp.toISOString();
    if (!byTs.has(key)) {
      byTs.set(key, { ts: row.timestamp, electricity: null, water: null });
    }
    byTs.get(key).electricity = toReading(row);
  }

  for (const row of watRows) {
    const key = row.timestamp.toISOString();
    if (!byTs.has(key)) {
      byTs.set(key, { ts: row.timestamp, electricity: null, water: null });
    }
    byTs.get(key).water = toReading(row);
  }

  let rows = [...byTs.values()]
    .sort((a, b) => b.ts - a.ts)
    .map(({ ts, electricity, water }) =>
      formatReadingRow(ts, electricity, water, hasElectricity, hasWater)
    );

  if (limit != null && limit > 0) {
    rows = rows.slice(0, limit);
  }

  return rows;
}

module.exports = { buildIndividualDetailedReadings, formatReadingRow };
