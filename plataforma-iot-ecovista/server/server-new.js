/**
 * Servidor principal - Versión refactorizada
 * Este archivo reemplazará server.js después de migrar todas las rutas
 */
const { app, initializeApp } = require('./app');
const config = require('./config/environment');
const logger = require('./utils/logger');

// Importar rutas legacy temporalmente
// TODO: Migrar todas las rutas a la nueva estructura
const express = require('express');
const { authenticateToken, authorize } = require('./middleware/auth.middleware');
const { query } = require('./database');

// Rutas legacy (se mantendrán hasta migrarlas)
// Por ahora, importamos las rutas del server.js original
// Esto se hará gradualmente

async function startServer() {
  try {
    // Inicializar aplicación
    await initializeApp();

    // Agregar rutas legacy temporalmente
    // TODO: Migrar estas rutas a módulos separados
    
    // Dashboard endpoint (mantener por ahora)
    app.get('/api/dashboard', authenticateToken, async (req, res, next) => {
      try {
        const timeframe = req.query.timeframe || '30';
        const days = parseInt(timeframe);
        
        // Esta lógica se moverá a un servicio después
        // Por ahora mantenemos la lógica original
        const sensorsResult = await query(
          `SELECT id, type FROM sensors WHERE type IN ('electricity', 'water')`
        );
        
        // ... resto de la lógica del dashboard
        // TODO: Migrar a dashboard.service.js
        
        res.json({ message: 'Dashboard endpoint - En migración' });
      } catch (error) {
        next(error);
      }
    });

    // Data endpoint
    app.get('/api/data', authenticateToken, async (req, res, next) => {
      try {
        const result = await query(`
          SELECT 
            s.id,
            s.name,
            s.type,
            s.unit,
            s.location,
            COALESCE(sr.value, 0) as value,
            COALESCE(sr.timestamp, CURRENT_TIMESTAMP) as timestamp
          FROM sensors s
          LEFT JOIN LATERAL (
            SELECT value, timestamp
            FROM sensor_readings
            WHERE sensor_id = s.id
            ORDER BY timestamp DESC
            LIMIT 1
          ) sr ON true
          WHERE s.is_active = true
          ORDER BY s.id
        `);

        const sensors = result.rows.map(row => ({
          id: row.id,
          name: row.name,
          value: parseFloat(row.value),
          unit: row.unit,
          location: row.location,
          timestamp: row.timestamp.toISOString()
        }));

        res.json({ sensors });
      } catch (error) {
        next(error);
      }
    });

    // Iniciar servidor
    const PORT = config.port;
    app.listen(PORT, () => {
      logger.info(`✅ Servidor corriendo en http://localhost:${PORT}`);
      logger.info(`📡 Ambiente: ${config.nodeEnv}`);
      logger.info(`📋 Endpoints disponibles:`);
      logger.info(`   GET  http://localhost:${PORT}/api/health`);
      logger.info(`   POST http://localhost:${PORT}/api/auth/login`);
      logger.info(`   POST http://localhost:${PORT}/api/auth/refresh`);
      logger.info(`   POST http://localhost:${PORT}/api/auth/forgot-password`);
      logger.info(`   POST http://localhost:${PORT}/api/auth/reset-password`);
    });

  } catch (error) {
    logger.error('❌ Error fatal al iniciar servidor:', error);
    process.exit(1);
  }
}

// Manejar errores no capturados
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

// Iniciar servidor
if (require.main === module) {
  startServer();
}

module.exports = { startServer };
