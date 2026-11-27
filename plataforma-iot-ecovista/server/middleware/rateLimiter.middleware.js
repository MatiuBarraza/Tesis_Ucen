/**
 * Rate limiting middleware
 */
const rateLimit = require('express-rate-limit');
const config = require('../config/environment');
const logger = require('../utils/logger');

// Rate limiter general para API
const apiLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.maxRequests,
  message: {
    error: 'Demasiadas peticiones desde esta IP, intenta de nuevo más tarde'
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    const p = (req.path || req.originalUrl || '').toLowerCase();
    // Health check
    if (p.includes('/health')) return true;
    // Integración ChirpStack (uplinks frecuentes, autenticación por API key)
    if (p.includes('/integrations/chirpstack') || p.includes('/integrations/')) return true;
    // Auth: tienen sus propios limitadores (path puede ser /auth/login o /api/auth/login)
    if (p.includes('/auth/login') || p.includes('/auth/refresh') || p.includes('/auth/forgot-password') || p.includes('/auth/reset-password')) return true;
    // Desarrollo: sesiones autenticadas del dashboard generan muchas peticiones legítimas
    if (process.env.NODE_ENV !== 'production' && req.headers.authorization) return true;
    return false;
  }
});

// Rate limiter para login (más restrictivo)
const loginLimiter = rateLimit({
  windowMs: config.rateLimit.loginWindowMs,
  max: config.rateLimit.loginMax,
  message: {
    error: 'Demasiados intentos de login. Intenta de nuevo en 15 minutos.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // No contar requests exitosos
  handler: (req, res) => {
    logger.warn('Rate limit excedido en login', {
      ip: req.ip,
      path: req.path
    });
    res.status(429).json({
      error: 'Demasiados intentos de login. Intenta de nuevo en 15 minutos.'
    });
  }
});

// Rate limiter para creación de recursos
const createLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: 10, // 10 creaciones por hora
  message: {
    error: 'Demasiadas creaciones. Intenta de nuevo más tarde.'
  },
  standardHeaders: true,
  legacyHeaders: false
});

// Rate limiter para cambio de contraseña (muy restrictivo)
const passwordChangeLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: 3, // Solo 3 intentos por hora
  message: {
    error: 'Demasiados intentos de cambio de contraseña. Intenta de nuevo en 1 hora.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true
});

// Rate limiter para recuperación de contraseña
const passwordResetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: 3, // Solo 3 intentos por hora por IP
  message: {
    error: 'Demasiados intentos de recuperación. Intenta de nuevo en 1 hora.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true
});

// Rate limiter para reset de contraseña (muy restrictivo)
const passwordResetConfirmLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: 5, // 5 intentos por hora
  message: {
    error: 'Demasiados intentos de reset. Intenta de nuevo en 1 hora.'
  },
  standardHeaders: true,
  legacyHeaders: false
});

module.exports = {
  apiLimiter,
  loginLimiter,
  createLimiter,
  passwordChangeLimiter,
  passwordResetLimiter,
  passwordResetConfirmLimiter
};
