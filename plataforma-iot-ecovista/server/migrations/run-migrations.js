const fs = require('fs');
const path = require('path');
const { query } = require('../database');
const logger = require('../utils/logger');

const MIGRATIONS_DIR = __dirname;

async function ensureMigrationsTable() {
  await query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id SERIAL PRIMARY KEY,
        filename VARCHAR(255) UNIQUE NOT NULL,
        executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
}

async function getExecutedMigrations() {
  const result = await query('SELECT filename FROM schema_migrations ORDER BY id');
  return new Set(result.rows.map((row) => row.filename));
}

function getMigrationFiles() {
  return fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith('.sql'))
    .sort();
}

async function runMigrations() {
  logger.info('Iniciando migraciones de base de datos...');

  await ensureMigrationsTable();
  const executed = await getExecutedMigrations();
  const files = getMigrationFiles();
  let applied = 0;

  for (const filename of files) {
    if (executed.has(filename)) {
      logger.info(`⏭️  Migración ya ejecutada: ${filename}`);
      continue;
    }

    const filePath = path.join(MIGRATIONS_DIR, filename);
    const sql = fs.readFileSync(filePath, 'utf8');

    logger.info(`🔄 Ejecutando migración: ${filename}`);
    await query(sql);
    await query('INSERT INTO schema_migrations (filename) VALUES ($1)', [filename]);
    logger.info(`✅ Migración aplicada: ${filename}`);
    applied += 1;
  }

  if (applied === 0) {
    logger.info('✅ Todas las migraciones ya están ejecutadas');
  } else {
    logger.info(`✅ ${applied} migración(es) aplicada(s)`);
  }
}

if (require.main === module) {
  runMigrations()
    .then(() => process.exit(0))
    .catch((error) => {
      logger.error('❌ Error al ejecutar migraciones:', error.message);
      process.exit(1);
    });
}

module.exports = { runMigrations };
