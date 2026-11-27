/**
 * Limpia datos operativos conservando solo lora_uplink_events (+ cuentas y migraciones).
 * Respalda uplinks antes de truncar porque TRUNCATE sensors CASCADE los borraría.
 *
 * Uso: node scripts/purge-keep-uplinks.js
 */
const path = require('path');
const { Pool } = require('pg');

require('dotenv').config({ path: path.join(__dirname, '..', '.env'), override: true });

const EXCLUDE = new Set(['users', 'roles', 'user_roles', 'schema_migrations', 'lora_uplink_events']);

function safeIdent(name) {
  if (!/^[a-z_][a-z0-9_]*$/i.test(name)) {
    throw new Error(`Nombre de tabla no válido: ${name}`);
  }
  return `"${name.replace(/"/g, '""')}"`;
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
    const before = await client.query('SELECT COUNT(*)::int AS uplinks FROM lora_uplink_events');
    const uplinkRows = await client.query('SELECT * FROM lora_uplink_events ORDER BY id');

    const { rows } = await client.query(`
      SELECT tablename
      FROM pg_tables
      WHERE schemaname = 'public'
        AND tablename NOT LIKE 'pg\\_%' ESCAPE '\\'
    `);

    const toTruncate = rows.map((r) => r.tablename).filter((t) => !EXCLUDE.has(t));

    await client.query('BEGIN');

    if (toTruncate.length > 0) {
      const list = toTruncate.map(safeIdent).join(', ');
      await client.query(`TRUNCATE TABLE ${list} RESTART IDENTITY CASCADE`);
    }

    if (uplinkRows.rows.length > 0) {
      for (const row of uplinkRows.rows) {
        await client.query(
          `INSERT INTO lora_uplink_events
             (id, sensor_id, dev_eui, f_cnt, rssi, snr, raw_payload_base64, decoded, received_at, deduplication_id)
           VALUES ($1, NULL, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [
            row.id,
            row.dev_eui,
            row.f_cnt,
            row.rssi,
            row.snr,
            row.raw_payload_base64,
            row.decoded,
            row.received_at,
            row.deduplication_id ?? null,
          ]
        );
      }
      await client.query(
        `SELECT setval(
           pg_get_serial_sequence('lora_uplink_events', 'id'),
           COALESCE((SELECT MAX(id) FROM lora_uplink_events), 1)
         )`
      );
    }

    await client.query('COMMIT');

    const after = await client.query(`
      SELECT
        (SELECT COUNT(*)::int FROM lora_uplink_events) AS uplinks,
        (SELECT COUNT(*)::int FROM sensors) AS sensors,
        (SELECT COUNT(*)::int FROM sensor_readings) AS readings,
        (SELECT COUNT(*)::int FROM water_alerts) AS water_alerts,
        (SELECT COUNT(*)::int FROM users) AS users
    `);

    console.log('Limpieza completada.');
    console.log(`  Uplinks conservados: ${before.rows[0].uplinks} → ${after.rows[0].uplinks}`);
    console.log(`  Tablas truncadas: ${toTruncate.length}`);
    console.log('  Estado final:', after.rows[0]);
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
