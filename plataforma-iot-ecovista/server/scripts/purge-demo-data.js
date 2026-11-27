/**
 * Elimina datos inventados / de demo. Conserva usuarios, roles y medidores LoRa reales.
 * Las lecturas válidas quedan ligadas a uplinks ChirpStack cuando existen.
 *
 * Uso: node scripts/purge-demo-data.js
 * Opcional: PURGE_ALL_READINGS=true para vaciar todo el historial (re-ingesta desde ChirpStack).
 */
const path = require('path');
const { Pool } = require('pg');

require('dotenv').config({ path: path.join(__dirname, '..', '.env'), override: true });

const PURGE_ALL = process.env.PURGE_ALL_READINGS === 'true';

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

    let delReadings;
    if (PURGE_ALL) {
      delReadings = await client.query('DELETE FROM sensor_readings');
    } else {
      delReadings = await client.query(`
        DELETE FROM sensor_readings sr
        WHERE NOT EXISTS (
          SELECT 1 FROM lora_uplink_events e
          WHERE e.sensor_id = sr.sensor_id
            AND e.received_at >= sr.timestamp - INTERVAL '10 minutes'
            AND e.received_at <= sr.timestamp + INTERVAL '10 minutes'
        )
      `);
    }

    const delAlerts = await client.query('DELETE FROM water_alerts');
    const delDaily = await client.query('DELETE FROM sustainability_daily');

    const delTargets = await client.query(`
      DELETE FROM site_sustainability_targets
      WHERE notes ILIKE '%arranque%' OR notes ILIKE '%ejemplo%'
    `);

    const delGhostSensors = await client.query(`
      DELETE FROM sensors
      WHERE dev_eui IS NULL AND type IN ('electricity', 'water_gray')
    `);

    const delFakeLora = await client.query(`
      DELETE FROM sensors
      WHERE dev_eui IN ('A8404177795DD778', 'C8404177795DD779')
        AND NOT EXISTS (
          SELECT 1 FROM lora_uplink_events e WHERE e.sensor_id = sensors.id
        )
    `);

    await client.query(`
      UPDATE company_settings
      SET empresa = CASE WHEN empresa ILIKE '%sitio piloto%' OR empresa ILIKE '%demo%' THEN '' ELSE empresa END,
          direccion = CASE WHEN direccion ILIKE '%sustentabilidad%' THEN '' ELSE direccion END,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = 1
    `);

    await client.query('COMMIT');

    const summary = await client.query(`
      SELECT
        (SELECT COUNT(*)::int FROM sensors WHERE dev_eui IS NOT NULL) AS lora_sensors,
        (SELECT COUNT(*)::int FROM sensor_readings) AS readings,
        (SELECT COUNT(*)::int FROM lora_uplink_events) AS uplinks,
        (SELECT COUNT(*)::int FROM water_alerts) AS water_alerts
    `);

    console.log('Purge demo completado:');
    console.log(`  Lecturas eliminadas: ${delReadings.rowCount}${PURGE_ALL ? ' (historial completo)' : ' (sin uplink asociado)'}`);
    console.log(`  Alertas de agua demo: ${delAlerts.rowCount}`);
    console.log(`  Sensores fantasma: ${delGhostSensors.rowCount}`);
    console.log(`  Sensores LoRa demo sin uplinks: ${delFakeLora.rowCount}`);
    console.log('Estado actual:', summary.rows[0]);
    console.log('Configure DEV_EUI_* en .env y envíe uplinks ChirpStack para datos reales.');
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
