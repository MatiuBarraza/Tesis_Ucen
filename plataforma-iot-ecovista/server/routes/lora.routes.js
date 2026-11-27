const express = require('express');
const router = express.Router();
const loraController = require('../controllers/lora.controller');
const { authenticateToken, authorize } = require('../middleware/auth.middleware');

router.get(
  '/health',
  authenticateToken,
  authorize('admin', 'resident', 'viewer'),
  loraController.getLoraHealth
);

router.get(
  '/inventory',
  authenticateToken,
  authorize('admin'),
  loraController.getLoraInventory
);

module.exports = router;
