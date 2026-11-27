/**
 * Elimina lecturas y sensores simulados; conserva medidores LoRa (dev_eui) y sus lecturas.
 * Uso: node scripts/purge-simulated-data.js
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

    const delReadings = await client.query(
      `DELETE FROM sensor_readings
       WHERE sensor_id IN (SELECT id FROM sensors WHERE dev_eui IS NULL)`
    );

    const delSensors = await client.query(
      `DELETE FROM sensors
       WHERE dev_eui IS NULL AND type IN ('electricity', 'water_gray')`
    );

    const delDaily = await client.query('DELETE FROM sustainability_daily');
    const delTargets = await client.query(
      `DELETE FROM site_sustainability_targets WHERE notes ILIKE '%ejemplo%'`
    );

    await client.query('COMMIT');

    const summary = await client.query(`
      SELECT
        (SELECT COUNT(*)::int FROM sensors WHERE dev_eui IS NOT NULL) AS lora_sensors,
        (SELECT COUNT(*)::int FROM sensor_readings) AS readings,
        (SELECT COUNT(*)::int FROM lora_uplink_events) AS uplinks
    `);

    console.log('Purge completado:');
    console.log(`  Lecturas simuladas eliminadas: ${delReadings.rowCount}`);
    console.log(`  Sensores fantasma eliminados: ${delSensors.rowCount}`);
    console.log(`  Filas sustainability_daily: ${delDaily.rowCount}`);
    console.log(`  Metas de ejemplo eliminadas: ${delTargets.rowCount}`);
    console.log('Estado actual:', summary.rows[0]);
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
