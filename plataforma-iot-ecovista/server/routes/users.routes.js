/**
 * Users Routes (administración de usuarios - solo admin)
 */
const express = require('express');
const router = express.Router();
const usersController = require('../controllers/users.controller');
const { authenticateToken, authorize } = require('../middleware/auth.middleware');
const { createLimiter } = require('../middleware/rateLimiter.middleware');
const { validate, schemas, sanitize } = require('../middleware/validation.middleware');

router.get('/', 
  authenticateToken, 
  authorize('admin'), 
  usersController.getAllUsers
);
router.post('/', 
  authenticateToken, 
  authorize('admin'),
  createLimiter,
  sanitize,
  validate(schemas.createUser),
  usersController.createUser
);
router.put('/:id', 
  authenticateToken, 
  authorize('admin'),
  sanitize,
  validate(schemas.updateUser),
  usersController.updateUser
);
router.put('/:id/role', 
  authenticateToken,
  authorize('admin'),
  sanitize,
  usersController.changeUserRole
);
router.delete('/:id', 
  authenticateToken, 
  authorize('admin'), 
  usersController.deleteUser
);

module.exports = router;
