/**
 * Rutas de autenticación
 */
const express = require('express');
const router = express.Router();
const authService = require('../services/auth.service');
const { loginLimiter } = require('../middleware/rateLimiter.middleware');
const { validate, schemas, sanitize } = require('../middleware/validation.middleware');
const { authenticateRefreshToken, generateTokenPair } = require('../middleware/auth.middleware');
const { query } = require('../database');
const logger = require('../utils/logger');

/**
 * @route POST /api/auth/login
 * @desc Autenticar usuario
 * @access Public
 */
router.post('/login', 
  loginLimiter,
  sanitize,
  validate(schemas.login),
  async (req, res, next) => {
    try {
      const { username, password } = req.body;
      const ipAddress = req.ip || req.connection.remoteAddress;

      const result = await authService.login(username, password, ipAddress);

      res.json({
        success: true,
        ...result
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @route POST /api/auth/refresh
 * @desc Renovar access token con refresh token
 * @access Public
 */
router.post('/refresh',
  authenticateRefreshToken,
  async (req, res, next) => {
    try {
      // Obtener usuario completo
      const userResult = await query(
        `SELECT u.id, u.username, u.email, u.created_at,
                COALESCE(
                  (SELECT r.name FROM roles r 
                   JOIN user_roles ur ON r.id = ur.role_id 
                   WHERE ur.user_id = u.id LIMIT 1),
                  'resident'
                ) as role
         FROM users u 
         WHERE u.id = $1`,
        [req.user.id]
      );

      if (userResult.rows.length === 0) {
        return res.status(404).json({ error: 'Usuario no encontrado' });
      }

      const user = userResult.rows[0];
      const tokens = generateTokenPair(user);

      res.json({
        success: true,
        ...tokens
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @route POST /api/auth/forgot-password
 * @desc Solicitar reset de contraseña
 * @access Public
 */
router.post('/forgot-password',
  sanitize,
  validate(schemas.passwordReset),
  async (req, res, next) => {
    try {
      const { email } = req.body;
      const result = await authService.requestPasswordReset(email);

      // En producción, el token se enviaría por email
      // Por ahora, lo retornamos solo en desarrollo
      if (process.env.NODE_ENV === 'development' && result.resetToken) {
        logger.warn('⚠️  MODO DESARROLLO: Token de reset expuesto', {
          email: result.user.email,
          token: result.resetToken
        });
        res.json({
          success: true,
          message: 'Email de recuperación enviado',
          // Solo en desarrollo
          ...(process.env.NODE_ENV === 'development' && {
            resetToken: result.resetToken,
            warning: 'Este token solo se muestra en desarrollo'
          })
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
  }
);

/**
 * @route POST /api/auth/reset-password
 * @desc Resetear contraseña con token
 * @access Public
 */
router.post('/reset-password',
  sanitize,
  validate(schemas.passwordResetConfirm),
  async (req, res, next) => {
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
  }
);

module.exports = router;
