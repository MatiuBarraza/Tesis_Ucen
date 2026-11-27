/**
 * Vacía datos operativos y conserva solo cuentas (users), roles y user_roles.
 * No toca schema_migrations. Recrea company_settings (fila 1) y un sensor LoRa.
 *
 * Uso: desde server/  →  node scripts/reset-data-keep-users.js
 * Opcional: DEV_EUI=... APPLICATION_ID=... node scripts/reset-data-keep-users.js
 */
const path = require('path');
const { Pool } = require('pg');

require('dotenv').config({ path: path.join(__dirname, '..', '.env'), override: true });

const EXCLUDE = new Set(['users', 'roles', 'user_roles', 'schema_migrations']);

const DEV_EUI = (process.env.DEV_EUI || 'a8404177795dd778').replace(/[^a-fA-F0-9]/g, '').toUpperCase();
const APPLICATION_ID = (process.env.APPLICATION_ID || 'b57ef28d-2760-43ac-98ca-fb6489e26181').trim();
const SENSOR_TYPE = (process.env.SENSOR_TYPE || 'water_gray').trim();
const SENSOR_UNIT = SENSOR_TYPE === 'water_gray' ? 'Litros' : 'kWh';
const SENSOR_NAME =
  SENSOR_TYPE === 'water_gray' ? 'Medidor de agua LoRa (ChirpStack)' : 'Medidor LoRa (ChirpStack)';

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
    const beforeUsers = await client.query('SELECT COUNT(*)::int AS c FROM users');

    const { rows } = await client.query(`
      SELECT tablename
      FROM pg_tables
      WHERE schemaname = 'public'
        AND tablename NOT LIKE 'pg\\_%' ESCAPE '\\'
    `);

    const toTruncate = rows.map((r) => r.tablename).filter((t) => !EXCLUDE.has(t));
    if (toTruncate.length === 0) {
      console.log('No hay tablas para truncar.');
    } else {
      const list = toTruncate.map(safeIdent).join(', ');
      await client.query(`TRUNCATE TABLE ${list} RESTART IDENTITY CASCADE`);
      console.log(`Truncadas ${toTruncate.length} tablas (conservando users, roles, user_roles, schema_migrations).`);
    }

    const afterUsers = await client.query('SELECT COUNT(*)::int AS c FROM users');
    if (afterUsers.rows[0].c !== beforeUsers.rows[0].c) {
      throw new Error('Inconsistencia: el conteo de users cambió; abortando.');
    }

    await client.query(`
      INSERT INTO company_settings (id, empresa, direccion, telefonos, identificacion, zona_horaria, imagen_login, validar_cedula)
      SELECT 1, '', '', '', '', 'America/Santiago', 'login-bg-6.jpg', true
      WHERE NOT EXISTS (SELECT 1 FROM company_settings WHERE id = 1)
    `);

    try {
      await client.query(`
        INSERT INTO site_sustainability_targets (year, target_co2e_kg_per_year, notes)
        VALUES (EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER, NULL, NULL)
        ON CONFLICT (year) DO NOTHING
      `);
    } catch (e) {
      if (e.code === '42P01') {
        console.log('Aviso: site_sustainability_targets no existe (migraciones antiguas); se omite.');
      } else {
        throw e;
      }
    }

    if (!['electricity', 'water_gray'].includes(SENSOR_TYPE)) {
      throw new Error(`SENSOR_TYPE inválido: ${SENSOR_TYPE}. Use electricity o water_gray.`);
    }

    await client.query(
      `INSERT INTO sensors (name, type, unit, location, is_active, dev_eui, chirpstack_application_id)
       VALUES ($1, $2, $3, 'ChirpStack', true, $4, $5)`,
      [SENSOR_NAME, SENSOR_TYPE, SENSOR_UNIT, DEV_EUI, APPLICATION_ID]
    );

    const sensor = await client.query(
      'SELECT id, dev_eui, chirpstack_application_id FROM sensors WHERE UPPER(TRIM(dev_eui)) = $1',
      [DEV_EUI]
    );
    console.log('Sensor creado:', sensor.rows[0]);
    console.log(`Usuarios conservados: ${afterUsers.rows[0].c}`);
    console.log(
      'Listo: usuarios/roles intactos; un sensor LoRa listo para ChirpStack. Configure CHIRPSTACK_INTEGRATION_API_KEY en .env.'
    );
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
