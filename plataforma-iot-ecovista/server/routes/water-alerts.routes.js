const express = require('express');
const router = express.Router();
const { authenticateToken, authorize } = require('../middleware/auth.middleware');
const waterAlertsController = require('../controllers/water-alerts.controller');

router.get('/', authenticateToken, authorize('admin', 'resident', 'viewer'), waterAlertsController.getWaterAlerts);
router.patch('/:id/acknowledge', authenticateToken, authorize('admin', 'resident'), waterAlertsController.acknowledgeAlert);
router.post('/evaluate', authenticateToken, authorize('admin'), waterAlertsController.evaluateWaterAlerts);

module.exports = router;
