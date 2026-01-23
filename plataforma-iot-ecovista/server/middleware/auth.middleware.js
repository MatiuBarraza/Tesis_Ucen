/**
 * Middleware de autenticación y autorización
 */
const jwt = require('jsonwebtoken');
const { AppError } = require('./errorHandler.middleware');
const config = require('../config/environment');
const logger = require('../utils/logger');
const { query } = require('../database');

/**
 * Verifica el token JWT
 */
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return next(new AppError('Token no proporcionado', 401));
    }

    const decoded = jwt.verify(token, config.jwt.secret);
    
    // Obtener usuario completo de la base de datos
    const result = await query(
      `SELECT u.id, u.username, u.email, u.created_at, 
              COALESCE(
                (SELECT r.name FROM roles r 
                 JOIN user_roles ur ON r.id = ur.role_id 
                 WHERE ur.user_id = u.id LIMIT 1),
                'resident'
              ) as role
       FROM users u 
       WHERE u.id = $1`,
      [decoded.id]
    );

    if (result.rows.length === 0) {
      return next(new AppError('Usuario no encontrado', 401));
    }

    req.user = {
      ...decoded,
      ...result.rows[0],
      role: result.rows[0].role
    };

    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return next(new AppError('Token expirado', 401));
    }
    if (error.name === 'JsonWebTokenError') {
      return next(new AppError('Token inválido', 401));
    }
    next(error);
  }
};

/**
 * Verifica que el usuario tenga un rol específico
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('No autenticado', 401));
    }

    if (!roles.includes(req.user.role)) {
      logger.warn('Acceso denegado por rol', {
        userId: req.user.id,
        userRole: req.user.role,
        requiredRoles: roles,
        path: req.path
      });
      return next(new AppError('Acceso denegado. Permisos insuficientes.', 403));
    }

    next();
  };
};

/**
 * Verifica refresh token
 */
const authenticateRefreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return next(new AppError('Refresh token no proporcionado', 401));
    }

    const decoded = jwt.verify(refreshToken, config.jwt.refreshSecret);
    
    // Obtener usuario completo de la base de datos
    const result = await query(
      `SELECT u.id, u.username, u.email, u.created_at, 
              COALESCE(
                (SELECT r.name FROM roles r 
                 JOIN user_roles ur ON r.id = ur.role_id 
                 WHERE ur.user_id = u.id LIMIT 1),
                'resident'
              ) as role
       FROM users u 
       WHERE u.id = $1`,
      [decoded.id]
    );

    if (result.rows.length === 0) {
      return next(new AppError('Usuario no encontrado', 401));
    }

    req.user = result.rows[0];
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return next(new AppError('Refresh token expirado', 401));
    }
    if (error.name === 'JsonWebTokenError') {
      return next(new AppError('Refresh token inválido', 401));
    }
    next(error);
  }
};

/**
 * Genera par de tokens (access + refresh)
 */
const generateTokenPair = (user) => {
  const accessToken = jwt.sign(
    {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role
    },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn }
  );

  const refreshToken = jwt.sign(
    { id: user.id },
    config.jwt.refreshSecret,
    { expiresIn: config.jwt.refreshExpiresIn }
  );

  return { accessToken, refreshToken };
};

module.exports = {
  authenticateToken,
  authorize,
  authenticateRefreshToken,
  generateTokenPair
};
