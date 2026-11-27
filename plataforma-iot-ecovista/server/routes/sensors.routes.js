/**
 * Sensors Routes
 */
const express = require('express');
const router = express.Router();
const sensorsController = require('../controllers/sensors.controller');
const { authenticateToken } = require('../middleware/auth.middleware');

router.get('/data', authenticateToken, sensorsController.getSensorsData);
router.get('/dashboard', authenticateToken, sensorsController.getDashboard);
router.get('/reports', authenticateToken, sensorsController.getReports);
router.get('/:id/readings', authenticateToken, sensorsController.getSensorReadings);

module.exports = router;
