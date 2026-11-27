const express = require('express');
const router = express.Router();
const { authenticateToken, authorize } = require('../middleware/auth.middleware');
const { getProfessionalDashboard } = require('../controllers/dashboard-professional.controller');

router.get(
  '/professional',
  authenticateToken,
  authorize('admin'),
  getProfessionalDashboard
);

module.exports = router;
