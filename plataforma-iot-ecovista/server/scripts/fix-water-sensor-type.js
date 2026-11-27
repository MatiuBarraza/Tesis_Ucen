/**
 * Corrige el tipo del sensor LoRa vinculado a ChirpStack cuando fue creado como electricity por error.
 * Uso: node scripts/fix-water-sensor-type.js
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

  const r = await pool.query(
    `UPDATE sensors
     SET type = 'water_gray', unit = 'Litros', name = 'Medidor de agua LoRa (ChirpStack)'
     WHERE dev_eui IS NOT NULL AND type = 'electricity'
     RETURNING id, type, unit, name, dev_eui`
  );

  console.log('Sensores actualizados:', r.rows.length ? r.rows : '(ninguno; ya eran water_gray o sin dev_eui)');
  await pool.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
