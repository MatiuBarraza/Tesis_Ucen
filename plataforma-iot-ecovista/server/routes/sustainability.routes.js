const express = require('express');
const router = express.Router();
const sustainabilityController = require('../controllers/sustainability.controller');
const { authenticateToken, authorize } = require('../middleware/auth.middleware');

router.get(
  '/summary',
  authenticateToken,
  authorize('admin', 'resident', 'viewer'),
  sustainabilityController.getSummary
);

module.exports = router;
