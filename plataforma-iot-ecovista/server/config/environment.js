/**
 * Validación y configuración de variables de entorno
 */
require('dotenv').config();

const requiredEnvVars = [
  'JWT_SECRET',
  'DB_HOST',
  'DB_NAME',
  'DB_USER',
  'DB_PASSWORD'
];

const validateEnvironment = () => {
  const missing = [];
  
  requiredEnvVars.forEach(varName => {
    if (!process.env[varName]) {
      missing.push(varName);
    }
  });

  // Validar JWT_SECRET no sea el valor por defecto
  if (process.env.JWT_SECRET === 'tu-secreto-super-seguro-cambiar-en-produccion') {
    console.warn('⚠️  ADVERTENCIA: JWT_SECRET está usando el valor por defecto. Cambia esto en producción!');
  }

  if (missing.length > 0) {
    console.error('❌ Variables de entorno faltantes:', missing.join(', '));
    console.error('📝 Por favor, crea un archivo .env basado en env.example');
    process.exit(1);
  }

  // Validar que en producción no se usen valores por defecto
  if (process.env.NODE_ENV === 'production') {
    if (process.env.JWT_SECRET === 'tu-secreto-super-seguro-cambiar-en-produccion') {
      console.error('❌ ERROR: JWT_SECRET no puede usar el valor por defecto en producción');
      process.exit(1);
    }
  }

  console.log('✅ Variables de entorno validadas correctamente');
};

module.exports = {
  validateEnvironment,
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  
  // JWT
  jwt: {
    secret: process.env.JWT_SECRET,
    refreshSecret: process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET + '_refresh',
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d'
  },
  
  // Database
  database: {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 5432,
    name: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    poolMax: parseInt(process.env.DB_POOL_MAX) || 20,
    poolIdleTimeout: parseInt(process.env.DB_POOL_IDLE_TIMEOUT) || 30000
  },
  
  // Redis
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379,
    password: process.env.REDIS_PASSWORD || null,
    ttl: parseInt(process.env.REDIS_TTL) || 3600
  },
  
  // CORS
  cors: {
    allowedOrigins: process.env.ALLOWED_ORIGINS 
      ? process.env.ALLOWED_ORIGINS.split(',')
      : ['http://localhost:3000']
  },
  
  // Email
  email: {
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.SMTP_FROM || 'noreply@ecovista.com'
  },
  
  // Frontend
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
  
  // Logging
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    file: process.env.LOG_FILE || 'logs/combined.log',
    errorFile: process.env.LOG_ERROR_FILE || 'logs/error.log'
  },
  
  // Rate Limiting
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutos
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
    loginMax: parseInt(process.env.RATE_LIMIT_LOGIN_MAX) || 5,
    loginWindowMs: parseInt(process.env.RATE_LIMIT_LOGIN_WINDOW_MS) || 15 * 60 * 1000
  }
};
