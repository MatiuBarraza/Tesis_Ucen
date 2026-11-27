/**
 * Alerts Routes - Umbrales y alertas (Admin)
 */
const express = require('express');
const router = express.Router();
const alertsController = require('../controllers/alerts.controller');
const { authenticateToken, authorize } = require('../middleware/auth.middleware');

router.get('/thresholds', authenticateToken, authorize('admin'), alertsController.getThresholds);
router.post('/thresholds', authenticateToken, authorize('admin'), alertsController.createThreshold);
router.delete('/thresholds/:id', authenticateToken, authorize('admin'), alertsController.deleteThreshold);
router.get('/history', authenticateToken, authorize('admin'), alertsController.getAlertHistory);
router.post('/evaluate', authenticateToken, authorize('admin'), alertsController.evaluateThresholds);

module.exports = router;
