/**
 * Rutas de autenticación
 */
const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { 
  loginLimiter, 
  passwordResetLimiter, 
  passwordResetConfirmLimiter 
} = require('../middleware/rateLimiter.middleware');
const { validate, schemas, sanitize } = require('../middleware/validation.middleware');

router.post('/login', 
  loginLimiter,
  sanitize,
  validate(schemas.login),
  authController.login
);

router.post('/refresh', authController.refresh);

router.post('/forgot-password',
  passwordResetLimiter,
  sanitize,
  validate(schemas.passwordReset),
  authController.forgotPassword
);

router.post('/reset-password',
  passwordResetConfirmLimiter,
  sanitize,
  validate(schemas.passwordResetConfirm),
  authController.resetPassword
);

module.exports = router;
