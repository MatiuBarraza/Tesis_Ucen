/**
 * Limpia lecturas y eventos LoRa para reiniciar medición por deltas (consumo incremental).
 * Conserva usuarios, sensores y configuración.
 *
 * Uso (desde server/): node scripts/reset-meter-readings-baseline.js
 */
const path = require('path');
const { Pool } = require('pg');

require('dotenv').config({ path: path.join(__dirname, '..', '.env'), override: true });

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

    const delReadings = await client.query('DELETE FROM sensor_readings');
    const delUplinks = await client.query('DELETE FROM lora_uplink_events');
    let delDedup = { rowCount: 0 };
    try {
      delDedup = await client.query('DELETE FROM chirpstack_uplink_idempotency');
    } catch (e) {
      if (e.code !== '42P01') throw e;
    }
    let delAlerts = { rowCount: 0 };
    try {
      delAlerts = await client.query('DELETE FROM alert_history');
    } catch (e) {
      if (e.code !== '42P01') throw e;
    }
    let delDaily = { rowCount: 0 };
    try {
      delDaily = await client.query('DELETE FROM sustainability_daily');
    } catch (e) {
      if (e.code !== '42P01') throw e;
    }

    let resetMeters = { rowCount: 0 };
    try {
      resetMeters = await client.query(
        'UPDATE sensors SET last_meter_reading = NULL, updated_at = CURRENT_TIMESTAMP'
      );
    } catch (e) {
      if (e.code === '42703') {
        console.warn('Aviso: columna last_meter_reading aún no existe; ejecute migraciones primero.');
      } else {
        throw e;
      }
    }

    await client.query('COMMIT');

    const summary = await client.query(`
      SELECT
        (SELECT COUNT(*)::int FROM sensors WHERE dev_eui IS NOT NULL) AS lora_sensors,
        (SELECT COUNT(*)::int FROM sensor_readings) AS readings
    `);

    console.log('Reinicio de medición completado:');
    console.log(`  Lecturas eliminadas: ${delReadings.rowCount}`);
    console.log(`  Eventos LoRa eliminados: ${delUplinks.rowCount}`);
    console.log(`  Idempotencia ChirpStack: ${delDedup.rowCount}`);
    console.log(`  Historial alertas: ${delAlerts.rowCount}`);
    console.log(`  sustainability_daily: ${delDaily.rowCount}`);
    console.log(`  Sensores con baseline reiniciado: ${resetMeters.rowCount}`);
    console.log('Estado:', summary.rows[0]);
    console.log(
      'La próxima uplink establecerá baseline (delta 0); las siguientes guardarán consumo = nuevo_acumulado − anterior.'
    );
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
