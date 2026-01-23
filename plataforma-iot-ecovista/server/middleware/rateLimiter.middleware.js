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
    // No aplicar rate limiting en health checks
    return req.path === '/api/health';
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
  }
});

module.exports = {
  apiLimiter,
  loginLimiter,
  createLimiter
};
