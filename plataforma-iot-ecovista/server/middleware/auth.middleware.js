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

    // Obtener usuario con rol y permisos del rol
    // Preferir rol admin cuando el usuario tiene múltiples roles (ORDER BY prioridad)
    const result = await query(
      `SELECT u.id, u.username, u.email, u.created_at,
              COALESCE(
                (SELECT r.name FROM user_roles ur
                 JOIN roles r ON r.id = ur.role_id
                 WHERE ur.user_id = u.id
                 ORDER BY CASE r.name WHEN 'admin' THEN 1 ELSE 2 END
                 LIMIT 1),
                'admin'
              ) as role,
              COALESCE(
                (SELECT r.permissions FROM user_roles ur
                 JOIN roles r ON r.id = ur.role_id
                 WHERE ur.user_id = u.id
                 ORDER BY CASE r.name WHEN 'admin' THEN 1 ELSE 2 END
                 LIMIT 1),
                '{}'::jsonb
              ) as permissions
       FROM users u
       WHERE u.id = $1`,
      [decoded.id]
    );

    if (result.rows.length === 0) {
      return next(new AppError('Usuario no encontrado', 401));
    }

    const row = result.rows[0];
    const permissions = typeof row.permissions === 'object' ? row.permissions : {};
    req.user = {
      ...decoded,
      id: row.id,
      username: row.username,
      email: row.email,
      created_at: row.created_at,
      role: row.role,
      permissions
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
 * Lista de módulos conocidos (para derivar enabled modules)
 */
const KNOWN_MODULES = [
  'users', 'sensors', 'reports', 'alerts', 'system', 'dashboard', 'profile',
  'edificios', 'carbon_footprint', 'goals', 'savings',
  'recommendations', 'benchmark', 'company', 'notifications', 'water_alerts',
  'reports_export', 'devices', 'badges', 'benchmark_neighbors',
  'recommendations_personalized', 'alerts_personal', 'consumption_history',
  'support', 'audit', 'iot_devices', 'reminders'
];

/**
 * Deriva la lista de módulos habilitados a partir del objeto permissions del rol.
 * Un módulo está habilitado si tiene al menos "read" o "*".
 */
const getEnabledModules = (permissions) => {
  if (!permissions || typeof permissions !== 'object') return [];
  return KNOWN_MODULES.filter((key) => {
    const actions = permissions[key];
    if (!Array.isArray(actions)) return false;
    return actions.includes('*') || actions.includes('read');
  });
};

/**
 * Verifica que el usuario tenga permiso en al menos uno de los módulos indicados.
 * Requiere que req.user.permissions esté cargado (authenticateToken).
 */
const authorizeModule = (...moduleKeys) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('No autenticado', 401));
    }
    const permissions = req.user.permissions || {};
    const hasAccess = moduleKeys.some((key) => {
      const actions = permissions[key];
      if (!Array.isArray(actions)) return false;
      return actions.includes('*') || actions.includes('read') || actions.includes('create') || actions.includes('update');
    });
    if (!hasAccess) {
      logger.warn('Acceso denegado por módulo', {
        userId: req.user.id,
        requiredModules: moduleKeys,
        path: req.path
      });
      return next(new AppError('Acceso denegado. No tienes permiso para este módulo.', 403));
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
    
    // Obtener usuario completo de la base de datos (priorizando rol admin si tiene varios)
    const result = await query(
      `SELECT u.id, u.username, u.email, u.created_at, 
              COALESCE(
                (SELECT r.name FROM roles r 
                 JOIN user_roles ur ON r.id = ur.role_id 
                 WHERE ur.user_id = u.id 
                 ORDER BY CASE r.name WHEN 'admin' THEN 1 ELSE 2 END
                 LIMIT 1),
                'admin'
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
  authorizeModule,
  getEnabledModules,
  authenticateRefreshToken,
  generateTokenPair
};
