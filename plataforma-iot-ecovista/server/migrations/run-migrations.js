/**
 * Script para ejecutar migraciones de base de datos
 */
const fs = require('fs');
const path = require('path');
const { query, pool } = require('../database');
const logger = require('../utils/logger');

const migrationsDir = path.join(__dirname);

async function runMigrations() {
  try {
    logger.info('Iniciando migraciones de base de datos...');

    // Crear tabla de control de migraciones
    await query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id SERIAL PRIMARY KEY,
        filename VARCHAR(255) UNIQUE NOT NULL,
        executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Obtener migraciones ejecutadas
    const executedMigrations = await query(
      'SELECT filename FROM schema_migrations ORDER BY id'
    );
    const executedFilenames = executedMigrations.rows.map(row => row.filename);

    // Leer archivos de migración
    const migrationFiles = fs.readdirSync(migrationsDir)
      .filter(file => file.endsWith('.sql'))
      .sort();

    let executedCount = 0;

    for (const file of migrationFiles) {
      if (executedFilenames.includes(file)) {
        logger.info(`⏭️  Migración ya ejecutada: ${file}`);
        continue;
      }

      logger.info(`🔄 Ejecutando migración: ${file}`);

      const migrationPath = path.join(migrationsDir, file);
      const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

      // Ejecutar migración en una transacción
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        
        // Ejecutar SQL de la migración
        await client.query(migrationSQL);
        
        // Registrar migración ejecutada
        await client.query(
          'INSERT INTO schema_migrations (filename) VALUES ($1)',
          [file]
        );
        
        await client.query('COMMIT');
        logger.info(`✅ Migración completada: ${file}`);
        executedCount++;
      } catch (error) {
        await client.query('ROLLBACK');
        logger.error(`❌ Error en migración ${file}:`, error);
        throw error;
      } finally {
        client.release();
      }
    }

    if (executedCount === 0) {
      logger.info('✅ Todas las migraciones ya están ejecutadas');
    } else {
      logger.info(`✅ ${executedCount} migración(es) ejecutada(s) exitosamente`);
    }

  } catch (error) {
    logger.error('❌ Error al ejecutar migraciones:', error);
    // Solo cerrar el pool si se ejecuta como script independiente
    if (require.main === module) {
      await pool.end();
      process.exit(1);
    } else {
      throw error;
    }
  }
  
  // Solo cerrar el pool si se ejecuta como script independiente
  if (require.main === module) {
    await pool.end();
  }
}

// Ejecutar si se llama directamente
if (require.main === module) {
  runMigrations();
}

module.exports = { runMigrations };
