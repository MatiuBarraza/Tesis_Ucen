/**
 * Servidor principal EcoVista - Versión Integrada
 * Integra todos los nuevos módulos de seguridad, autenticación y estructura
 */
const express = require('express');
const bodyParser = require('body-parser');
const compression = require('compression');

// Nuevos módulos
const envConfig = require('./config/environment');
const { validateEnvironment } = envConfig;
const { helmetConfig, corsConfig } = require('./middleware/security.middleware');
const { 
  apiLimiter, 
  loginLimiter, 
  createLimiter,
  passwordChangeLimiter,
  passwordResetLimiter,
  passwordResetConfirmLimiter
} = require('./middleware/rateLimiter.middleware');
const { authenticateToken, authorize, generateTokenPair } = require('./middleware/auth.middleware');
const { errorHandler, notFound, AppError } = require('./middleware/errorHandler.middleware');
const { validate, schemas, sanitize } = require('./middleware/validation.middleware');
const logger = require('./utils/logger');
const authService = require('./services/auth.service');
const { query, initDatabase, seedDatabase, pool } = require('./database');
const { runMigrations } = require('./migrations/run-migrations');
const { ensureAdminComplete } = require('./scripts/ensure-admin-complete');
const { startChirpStackMqttBridge } = require('./services/chirpstack-mqtt-bridge.service');
const { repairOrphanUplinkEvents } = require('./services/chirpstack-uplink.service');
const { startAutomationScheduler } = require('./services/automation.scheduler');
const { syncElectricityOnlineHeartbeat } = require('./utils/electricity-online-sync.util');

// Validar variables de entorno al iniciar
try {
  validateEnvironment();
} catch (error) {
  console.error('❌ Error en configuración:', error.message);
  process.exit(1);
}

const app = express();
const PORT = envConfig.port;

// Trust proxy para rate limiting correcto
app.set('trust proxy', 1);

// Middleware de seguridad
app.use(helmetConfig);
app.use(corsConfig);

// Compresión
app.use(compression());

// Body parser
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting general (excepto health check)
app.use('/api', (req, res, next) => {
  if (req.path === '/health') {
    return next();
  }
  apiLimiter(req, res, next);
});

// Logging middleware estructurado
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const responseTime = Date.now() - start;
    logger.logRequest(req, res, responseTime);
  });
  next();
});

// ============================================
// RUTAS MODULARES (Patrón MVC)
// ============================================

// Importar rutas modulares
const healthRoutes = require('./routes/health.routes');
const authRoutes = require('./routes/auth.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const sensorsRoutes = require('./routes/sensors.routes');
const userRoutes = require('./routes/user.routes');
const usersRoutes = require('./routes/users.routes');
const recommendationsRoutes = require('./routes/recommendations.routes');
const companyRoutes = require('./routes/company.routes');
const carbonFootprintRoutes = require('./routes/carbon-footprint.routes');
const goalsRoutes = require('./routes/goals.routes');
const savingsRoutes = require('./routes/savings.routes');
const alertsRoutes = require('./routes/alerts.routes');
const benchmarkRoutes = require('./routes/benchmark.routes');
const auditRoutes = require('./routes/audit.routes');
const iotDevicesRoutes = require('./routes/iot-devices.routes');
const comparisonsRoutes = require('./routes/comparisons.routes');
const remindersRoutes = require('./routes/reminders.routes');
const faqRoutes = require('./routes/faq.routes');
const sustainabilityRoutes = require('./routes/sustainability.routes');
const loraRoutes = require('./routes/lora.routes');
const waterAlertsRoutes = require('./routes/water-alerts.routes');
const notificationsRoutes = require('./routes/notifications.routes');
const integrationsRoutes = require('./routes/integrations.routes');
const analyticsRoutes = require('./routes/analytics.routes');
const reportsExportRoutes = require('./routes/reports-export.routes');
const securityAdvancedRoutes = require('./routes/security-advanced.routes');
const personalizationRoutes = require('./routes/personalization.routes');
const collaborationRoutes = require('./routes/collaboration.routes');
const { mountSwagger } = require('./config/swagger');
const { initRealtime } = require('./services/realtime.service');
const features = require('./config/features');

// Índice del API (GET /api o /api/) — no confundir con el frontend en :3000
app.get(['/api', '/api/'], (req, res) => {
  res.json({
    success: true,
    name: 'EcoVista API',
    environment: envConfig.nodeEnv,
    frontend: envConfig.frontendUrl,
    health: '/api/health',
    hint: 'La interfaz web está en el frontend (puerto 3000). Aquí solo hay endpoints JSON.',
    endpoints: {
      public: ['/api/health', '/api/auth/login', '/api/integrations/chirpstack/uplink'],
      authenticated: [
        '/api/dashboard',
        '/api/sensors/data',
        '/api/lora/health',
        '/api/sustainability',
        '/api/users',
      ],
    },
  });
});

// Registrar rutas: company ANTES que el genérico /api (sensors) para que /api/company/settings no sea capturado por /api
app.use('/api/health', healthRoutes);
// Integración ChirpStack (API key) — registro explícito antes de rate limit en /api si se ajusta skip
app.use('/api/integrations', integrationsRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/company', companyRoutes);
app.use('/api/user', userRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/recommendations', recommendationsRoutes);
app.use('/api/carbon-footprint', carbonFootprintRoutes);
app.use('/api/goals', goalsRoutes);
app.use('/api/savings', savingsRoutes);
app.use('/api/alerts', alertsRoutes);
app.use('/api/benchmark', benchmarkRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/iot-devices', iotDevicesRoutes);
app.use('/api/consumption', comparisonsRoutes);
app.use('/api/reminders', remindersRoutes);
app.use('/api/faq', faqRoutes);
app.use('/api/sustainability', sustainabilityRoutes);
app.use('/api/lora', loraRoutes);
app.use('/api/water-alerts', waterAlertsRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/reports', reportsExportRoutes);
app.use('/api/security', securityAdvancedRoutes);
app.use('/api/personalization', personalizationRoutes);
app.use('/api/collaboration', collaborationRoutes);

// API v1 alias (backward compatible)
app.use('/api/v1/health', healthRoutes);
app.use('/api/v1/integrations', integrationsRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/company', companyRoutes);
app.use('/api/v1/user', userRoutes);
app.use('/api/v1/users', usersRoutes);
app.use('/api/v1/recommendations', recommendationsRoutes);
app.use('/api/v1/carbon-footprint', carbonFootprintRoutes);
app.use('/api/v1/goals', goalsRoutes);
app.use('/api/v1/savings', savingsRoutes);
app.use('/api/v1/alerts', alertsRoutes);
app.use('/api/v1/benchmark', benchmarkRoutes);
app.use('/api/v1/audit', auditRoutes);
app.use('/api/v1/iot-devices', iotDevicesRoutes);
app.use('/api/v1/consumption', comparisonsRoutes);
app.use('/api/v1/reminders', remindersRoutes);
app.use('/api/v1/faq', faqRoutes);
app.use('/api/v1/sustainability', sustainabilityRoutes);
app.use('/api/v1/lora', loraRoutes);
app.use('/api/v1/water-alerts', waterAlertsRoutes);
app.use('/api/v1/notifications', notificationsRoutes);
app.use('/api/v1/analytics', analyticsRoutes);
app.use('/api/v1/reports', reportsExportRoutes);
app.use('/api/v1/security', securityAdvancedRoutes);
app.use('/api/v1/personalization', personalizationRoutes);
app.use('/api/v1/collaboration', collaborationRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1', sensorsRoutes);

mountSwagger(app);

// Prometheus metrics (optional)
try {
  const client = require('prom-client');
  const register = new client.Registry();
  client.collectDefaultMetrics({ register });
  app.get('/api/metrics', async (req, res) => {
    res.set('Content-Type', register.contentType);
    res.end(await register.metrics());
  });
} catch (_) {
  // prom-client optional
}

app.use('/api/dashboard', dashboardRoutes);
app.use('/api', sensorsRoutes);

// Redirigir raíz al frontend (para quien accede por IP al puerto del API por error)
app.get('/', (req, res) => {
  res.redirect(302, envConfig.frontendUrl);
});

// ============================================
// MANEJO DE ERRORES Y 404
// ============================================

// 404 handler
app.use(notFound);

// Error handler (debe ser el último)
app.use(errorHandler);

// ============================================
// INICIALIZACIÓN DEL SERVIDOR
// ============================================

const startServer = async () => {
  logger.info('🚀 Iniciando servidor EcoVista...');
  
  // Intentar crear la base de datos si no existe
  try {
    const { Client } = require('pg');
    const adminClient = new Client({
      host: envConfig.database.host,
      port: envConfig.database.port,
      database: 'postgres',
      user: envConfig.database.user,
      password: envConfig.database.password,
    });
    
    logger.info('🔄 Verificando/Creando base de datos...');
    await adminClient.connect();
    
    const dbCheck = await adminClient.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`,
      [envConfig.database.name]
    );

    if (dbCheck.rows.length === 0) {
      await adminClient.query(`CREATE DATABASE ${envConfig.database.name}`);
      logger.info(`✅ Base de datos "${envConfig.database.name}" creada exitosamente`);
    } else {
      logger.info(`ℹ️  La base de datos "${envConfig.database.name}" ya existe`);
    }
    
    await adminClient.end();
  } catch (error) {
    if (error.code === '28P01') {
      logger.error('❌ Error de autenticación con PostgreSQL');
      logger.error('📝 Por favor, actualiza el archivo .env con la contraseña correcta');
    } else if (error.code === 'ECONNREFUSED') {
      logger.error('❌ No se puede conectar a PostgreSQL');
      logger.error('📝 Asegúrate de que PostgreSQL esté instalado y corriendo');
    } else {
      logger.warn('ℹ️  No se pudo verificar/crear la base de datos automáticamente:', error.message);
    }
  }
  
  try {
    // Initialize database
    logger.info('🔄 Inicializando tablas de base de datos...');
    await initDatabase();
    logger.info('✅ Tablas verificadas/creadas');

    // Ejecutar migraciones (roles/permisos, ChirpStack 028–029, etc.) antes del seed
    logger.info('🔄 Ejecutando migraciones (server/migrations; p. ej. 028_chirpstack_dedup_payload_key, 029_chirpstack_uplink_idempotency)...');
    await runMigrations();
    logger.info('✅ Migraciones ejecutadas (pendientes aplicadas; las ya registradas se omiten)');

    await seedDatabase();
    logger.info('✅ Bootstrap de cuentas completado (lecturas solo vía ChirpStack uplink)');

    try {
      await ensureAdminComplete();
    } catch (error) {
      logger.warn('⚠️  Advertencia al asegurar administrador completo:', error.message);
    }
  } catch (error) {
    logger.error('⚠️  Advertencia: Error al conectar con la base de datos:', error.message);
    if (error.code === 'ECONNREFUSED') {
      logger.error('⚠️  PostgreSQL no está corriendo. Por favor inicia el servicio.');
    } else if (error.code === '28P01') {
      logger.error('⚠️  Error de autenticación. Verifica usuario y contraseña en .env');
    } else if (error.code === '3D000') {
      logger.error('⚠️  La base de datos no existe.');
    }
    logger.warn('⚠️  El servidor iniciará pero algunas funcionalidades pueden no estar disponibles.');
  }
  
  // Un solo puerto (PORT en .env). Si está ocupado, salir con error claro — sin puertos alternos ni archivos en client/.
  const httpServer = app.listen(PORT, '0.0.0.0', () => {
    if (features.realtime) {
      initRealtime(httpServer);
      logger.info('✅ Socket.io realtime habilitado');
    }
    startChirpStackMqttBridge();
    syncElectricityOnlineHeartbeat().catch((err) => {
      logger.warn('No se pudo sincronizar estado en línea del medidor eléctrico', {
        message: err.message,
      });
    });
    repairOrphanUplinkEvents().catch((err) => {
      logger.warn('No se pudieron re-vincular uplinks huérfanos', { message: err.message });
    });
    startAutomationScheduler();

    logger.info(`\n${'='.repeat(60)}`);
    logger.info(`✅ Servidor corriendo en http://localhost:${PORT}`);
    logger.info(`${'='.repeat(60)}`);
    logger.info(`📡 Ambiente: ${envConfig.nodeEnv}`);
    logger.info(`📋 Endpoints principales:`);
    logger.info(`   GET  http://localhost:${PORT}/api/health`);
    logger.info(`   POST http://localhost:${PORT}/api/auth/login`);
    logger.info(`   POST http://localhost:${PORT}/api/auth/refresh`);
    logger.info(`   POST http://localhost:${PORT}/api/auth/forgot-password`);
    logger.info(`   POST http://localhost:${PORT}/api/auth/reset-password`);
    logger.info(`   GET  http://localhost:${PORT}/api/dashboard (requiere auth)`);
    logger.info(`   POST http://localhost:${PORT}/api/integrations/chirpstack/uplink (ChirpStack HTTP)`);
    logger.info(`   MQTT uplinks automáticos si CHIRPSTACK_MQTT_URL está accesible`);
    logger.info(`   GET  http://localhost:${PORT}/api/users (requiere auth - admin)`);
    logger.info(`${'='.repeat(60)}\n`);
  });

  httpServer.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      logger.error(
        `❌ Puerto ${PORT} en uso. Cierre la otra instancia del API (u otro proceso) o cambie PORT en server/.env.`
      );
    } else {
      logger.error('❌ Error al iniciar el servidor:', err);
    }
    process.exit(1);
  });
};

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
startServer().catch(error => {
  logger.error('❌ Error fatal al iniciar:', error);
  process.exit(1);
});
