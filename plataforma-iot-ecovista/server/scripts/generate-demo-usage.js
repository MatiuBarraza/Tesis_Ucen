/**
 * Historial mínimo del medidor de agua LoRa:
 * - 4 días (1 por semana a lo largo de ~1 mes)
 * - Lecturas cada 3 h en esos días (07–22)
 * - No modifica last_meter_reading
 * - Alertas de ejemplo solo reconocidas (historial)
 *
 * Uso: node scripts/generate-demo-usage.js
 */
const path = require('path');
const { Pool } = require('pg');

require('dotenv').config({ path: path.join(__dirname, '..', '.env'), override: true });

const INTERVAL_HOURS = 3;
const DAY_HOURS = [7, 10, 13, 16, 19, 22]; // cada 3 h en el día

function mulberry32(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20260715);

function round(n, digits = 2) {
  const p = 10 ** digits;
  return Math.round(n * p) / p;
}

/** 4 fechas: hoy y 7, 14, 21 días atrás (1 día / semana). */
function sampleDays() {
  const days = [];
  const base = new Date();
  base.setHours(12, 0, 0, 0);
  for (let week = 3; week >= 0; week -= 1) {
    const d = new Date(base);
    d.setDate(d.getDate() - week * 7);
    days.push(d);
  }
  return days;
}

function waterDeltaLiters(hour) {
  let rate; // L/h
  if (hour < 10) rate = 50 + rand() * 40;
  else if (hour < 14) rate = 35 + rand() * 25;
  else if (hour < 18) rate = 30 + rand() * 20;
  else rate = 45 + rand() * 35;
  return round(rate * INTERVAL_HOURS, 2);
}

async function main() {
  const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 5432,
    database: process.env.DB_NAME || 'ecovista',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
  });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const waterRes = await client.query(
      `SELECT id, name, last_meter_reading FROM sensors
       WHERE type = 'water_gray' AND is_active = true AND dev_eui IS NOT NULL
       ORDER BY id LIMIT 1`
    );
    if (!waterRes.rows[0]) {
      throw new Error('No hay medidor de agua LoRa activo.');
    }
    const water = waterRes.rows[0];
    const meterBefore = water.last_meter_reading;

    // Limpia historial / simulado operativo (conserva sensores y uplinks LoRa)
    await client.query('DELETE FROM sensor_readings');
    await client.query('DELETE FROM water_alerts');
    await client.query('DELETE FROM sustainability_daily');
    await client.query('DELETE FROM alert_history');
    await client.query(
      `DELETE FROM sensors
       WHERE (dev_eui IS NULL AND type IN ('electricity', 'water_gray'))
          OR (type = 'electricity' AND UPPER(TRIM(dev_eui)) = 'C8404177795DD779')`
    );

    const days = sampleDays();
    let inserted = 0;
    let totalLiters = 0;
    const dayLabels = [];

    for (const day of days) {
      const label = day.toISOString().slice(0, 10);
      dayLabels.push(label);
      for (const hour of DAY_HOURS) {
        const ts = new Date(day);
        ts.setHours(hour, 0, 0, 0);
        if (ts > new Date()) continue;

        const delta = waterDeltaLiters(hour);
        await client.query(
          `INSERT INTO sensor_readings (sensor_id, value, timestamp)
           VALUES ($1, $2, $3)
           ON CONFLICT (sensor_id, timestamp) DO NOTHING`,
          [water.id, delta, ts]
        );
        inserted += 1;
        totalLiters += delta;
      }
    }

    await client.query(
      `INSERT INTO sustainability_daily (day, total_kwh, total_water_liters, co2e_kg)
       SELECT DATE_TRUNC('day', sr.timestamp)::date,
              0,
              SUM(sr.value),
              (SUM(sr.value) / 1000.0) * $2
       FROM sensor_readings sr
       WHERE sr.sensor_id = $1
       GROUP BY 1
       ON CONFLICT (day) DO UPDATE SET
         total_water_liters = EXCLUDED.total_water_liters,
         co2e_kg = EXCLUDED.co2e_kg,
         updated_at = CURRENT_TIMESTAMP`,
      [water.id, parseFloat(String(process.env.CO2_FACTOR_WATER_M3 || '0.344'))]
    );

    // 2 alertas de ejemplo reconocidas (historial; no activas)
    await client.query(
      `INSERT INTO water_alerts (sensor_id, type, threshold_value, observed_value, triggered_at, acknowledged)
       VALUES
         ($1, 'consumo_alto', 1100, 1260, $2::timestamptz - INTERVAL '14 days', true),
         ($1, 'anomalia', 700, 890, $2::timestamptz - INTERVAL '21 days', true)`,
      [water.id, days[0].toISOString()]
    );

    const after = await client.query(`SELECT last_meter_reading FROM sensors WHERE id = $1`, [
      water.id,
    ]);
    if (String(after.rows[0].last_meter_reading) !== String(meterBefore)) {
      await client.query(`UPDATE sensors SET last_meter_reading = $2 WHERE id = $1`, [
        water.id,
        meterBefore,
      ]);
    }

    await client.query('COMMIT');

    console.log('Datos mínimos de agua generados:');
    console.log(`  Sensor: #${water.id} ${water.name}`);
    console.log(`  Días (1/semana): ${dayLabels.join(', ')}`);
    console.log(`  Lecturas: ${inserted} (cada ${INTERVAL_HOURS}h: ${DAY_HOURS.join(', ')})`);
    console.log(`  Total deltas: ${round(totalLiters, 1)} L`);
    console.log(`  Contador last_meter_reading: intacto (${meterBefore})`);
    console.log('  Historial/simulado previo: eliminado');
    console.log('  Alertas ejemplo: 2 reconocidas (filtro Historial)');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
