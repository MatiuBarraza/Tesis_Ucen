/**
 * User Routes (perfil del usuario autenticado)
 */
const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { authenticateToken } = require('../middleware/auth.middleware');
const { passwordChangeLimiter } = require('../middleware/rateLimiter.middleware');
const { validate, schemas, sanitize } = require('../middleware/validation.middleware');

router.get('/me', authenticateToken, userController.getMe);
router.get('/profile', authenticateToken, userController.getProfile);
router.put('/profile', 
  authenticateToken,
  sanitize,
  validate(schemas.updateUserProfile),
  userController.updateProfile
);
router.put('/avatar',
  authenticateToken,
  sanitize,
  userController.updateAvatar
);
router.delete('/avatar', authenticateToken, userController.deleteAvatar);
router.put('/password', 
  authenticateToken,
  passwordChangeLimiter,
  sanitize,
  validate(schemas.changePassword),
  userController.changePassword
);

module.exports = router;
