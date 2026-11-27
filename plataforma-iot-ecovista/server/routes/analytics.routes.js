const express = require('express');
const { authenticateToken } = require('../middleware/auth.middleware');
const ctrl = require('../controllers/analytics.controller');

const router = express.Router();
router.use(authenticateToken);

router.get('/forecast', ctrl.getForecast);
router.get('/forecast/:sensorId', ctrl.getForecast);
router.get('/anomalies', ctrl.getAnomalies);
router.get('/anomalies/:sensorId', ctrl.getAnomalies);
router.get('/insights', ctrl.getInsights);
router.get('/benchmark-extended', ctrl.getBenchmarkExtended);

module.exports = router;
