/**
 * Configuración de la aplicación Express
 */
const express = require('express');
const bodyParser = require('body-parser');
const compression = require('compression');
const { validateEnvironment } = require('./config/environment');
const { helmetConfig, corsConfig } = require('./middleware/security.middleware');
const { apiLimiter } = require('./middleware/rateLimiter.middleware');
const { errorHandler, notFound } = require('./middleware/errorHandler.middleware');
const logger = require('./utils/logger');
const { query, initDatabase, seedDatabase } = require('./database');
const { runMigrations } = require('./migrations/run-migrations');

// Validar variables de entorno
validateEnvironment();

const app = express();

// Trust proxy (para rate limiting con IPs correctas)
app.set('trust proxy', 1);

// Middleware de seguridad
app.use(helmetConfig);
app.use(corsConfig);

// Compresión
app.use(compression());

// Body parser
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting general
app.use('/api', apiLimiter);

// Logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const responseTime = Date.now() - start;
    logger.logRequest(req, res, responseTime);
  });
  
  next();
});

// Health check (sin rate limiting)
app.get('/api/health', async (req, res) => {
  const health = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    uptime: process.uptime(),
    checks: {}
  };

  // Verificar base de datos
  try {
    await query('SELECT 1');
    health.checks.database = 'ok';
  } catch (error) {
    health.checks.database = 'error';
    health.status = 'degraded';
  }

  const statusCode = health.status === 'ok' ? 200 : 503;
  res.status(statusCode).json(health);
});

// Importar rutas
const authRoutes = require('./routes/auth.routes');

// Usar rutas
app.use('/api/auth', authRoutes);

// NOTA: Las rutas existentes del server.js original se mantendrán
// hasta que se migren completamente a la nueva estructura
// Por ahora, el server.js original seguirá funcionando independientemente

// 404 handler
app.use(notFound);

// Error handler (debe ser el último middleware)
app.use(errorHandler);

// Función para inicializar la aplicación
async function initializeApp() {
  try {
    logger.info('🚀 Iniciando aplicación EcoVista...');

    // Inicializar base de datos
    logger.info('🔄 Inicializando base de datos...');
    await initDatabase();
    await seedDatabase();
    logger.info('✅ Base de datos inicializada');

    // Ejecutar migraciones
    logger.info('🔄 Ejecutando migraciones...');
    await runMigrations();
    logger.info('✅ Migraciones ejecutadas');

    return app;
  } catch (error) {
    logger.error('❌ Error al inicializar aplicación:', error);
    throw error;
  }
}

module.exports = { app, initializeApp };
