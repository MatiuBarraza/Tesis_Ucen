/**
 * Script de backup automatizado de base de datos
 */
const { exec } = require('child_process');
const path = require('path');
const fs = require('fs');
const config = require('../config/environment');
const logger = require('../utils/logger');

const BACKUP_DIR = path.join(__dirname, '../../backups');
const MAX_BACKUPS = 10; // Mantener solo los últimos 10 backups

async function createBackup() {
  try {
    // Crear directorio de backups si no existe
    if (!fs.existsSync(BACKUP_DIR)) {
      fs.mkdirSync(BACKUP_DIR, { recursive: true });
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFile = path.join(BACKUP_DIR, `ecovista-backup-${timestamp}.sql`);

    logger.info('Iniciando backup de base de datos...');

    const pgDumpCommand = `pg_dump -h ${config.database.host} -p ${config.database.port} -U ${config.database.user} -d ${config.database.name} -F c -f "${backupFile}"`;

    exec(pgDumpCommand, { env: { ...process.env, PGPASSWORD: config.database.password } }, (error, stdout, stderr) => {
      if (error) {
        logger.error('Error al crear backup:', error);
        return;
      }

      if (stderr) {
        logger.warn('Advertencias en backup:', stderr);
      }

      logger.info(`✅ Backup creado exitosamente: ${backupFile}`);

      // Limpiar backups antiguos
      cleanupOldBackups();
    });

  } catch (error) {
    logger.error('Error en proceso de backup:', error);
  }
}

function cleanupOldBackups() {
  try {
    const files = fs.readdirSync(BACKUP_DIR)
      .filter(file => file.startsWith('ecovista-backup-') && file.endsWith('.sql'))
      .map(file => ({
        name: file,
        path: path.join(BACKUP_DIR, file),
        time: fs.statSync(path.join(BACKUP_DIR, file)).mtime.getTime()
      }))
      .sort((a, b) => b.time - a.time); // Más recientes primero

    // Eliminar backups antiguos
    if (files.length > MAX_BACKUPS) {
      const toDelete = files.slice(MAX_BACKUPS);
      toDelete.forEach(file => {
        fs.unlinkSync(file.path);
        logger.info(`🗑️  Backup antiguo eliminado: ${file.name}`);
      });
    }
  } catch (error) {
    logger.error('Error al limpiar backups antiguos:', error);
  }
}

// Ejecutar si se llama directamente
if (require.main === module) {
  createBackup();
}

module.exports = { createBackup };
