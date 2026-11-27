/**
 * Auth Controller
 */
const jwt = require('jsonwebtoken');
const envConfig = require('../config/environment');
const { query } = require('../database');
const { generateTokenPair } = require('../middleware/auth.middleware');
const { AppError } = require('../middleware/errorHandler.middleware');
const authService = require('../services/auth.service');
const auditService = require('../services/audit.service');
const logger = require('../utils/logger');

const login = async (req, res, next) => {
  try {
    const { username, password } = req.body;
    const ipAddress = req.ip || req.connection?.remoteAddress;

    const result = await authService.login(username, password, ipAddress);

    auditService.log({
      userId: result.user?.id,
      action: 'login',
      entity: 'auth',
      entityId: result.user?.id,
      newValues: { username: result.user?.username },
      ipAddress,
      userAgent: req.get('user-agent')
    });

    res.json({
      success: true,
      ...result,
      token: result.accessToken // Compatibilidad con cliente existente
    });
  } catch (error) {
    next(error);
  }
};

const refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return next(new AppError('Refresh token no proporcionado', 401));
    }

    const decoded = jwt.verify(refreshToken, envConfig.jwt.refreshSecret);

    // Obtener usuario completo (priorizando rol admin si tiene varios)
    const userResult = await query(
      `SELECT u.id, u.username, u.email, u.display_name, u.created_at,
              COALESCE(
                (SELECT r.name FROM roles r 
                 JOIN user_roles ur ON r.id = ur.role_id 
                 WHERE ur.user_id = u.id 
                 ORDER BY CASE r.name WHEN 'admin' THEN 1 WHEN 'resident' THEN 2 WHEN 'viewer' THEN 3 ELSE 4 END
                 LIMIT 1),
                'resident'
              ) as role
       FROM users u 
       WHERE u.id = $1`,
      [decoded.id]
    );

    if (userResult.rows.length === 0) {
      return next(new AppError('Usuario no encontrado', 404));
    }

    const user = userResult.rows[0];
    const tokens = generateTokenPair(user);

    res.json({
      success: true,
      ...tokens
    });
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

const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const result = await authService.requestPasswordReset(email);

    // En desarrollo, mostrar token (en producción se enviaría por email)
    if (envConfig.nodeEnv === 'development' && result.resetToken) {
      logger.warn('⚠️  MODO DESARROLLO: Token de reset expuesto', {
        email: result.user.email,
        token: result.resetToken
      });
      res.json({
        success: true,
        message: 'Email de recuperación enviado',
        resetToken: result.resetToken,
        warning: 'Este token solo se muestra en desarrollo'
      });
    } else {
      res.json({
        success: true,
        message: 'Si el email existe, se enviará un enlace de recuperación'
      });
    }
  } catch (error) {
    next(error);
  }
};

const resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;
    await authService.resetPassword(token, newPassword);

    res.json({
      success: true,
      message: 'Contraseña actualizada correctamente'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  login,
  refresh,
  forgotPassword,
  resetPassword
};
