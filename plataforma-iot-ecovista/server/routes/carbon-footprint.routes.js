/**
 * Carbon Footprint Routes
 */
const express = require('express');
const router = express.Router();
const carbonFootprintController = require('../controllers/carbon-footprint.controller');
const { authenticateToken, authorize } = require('../middleware/auth.middleware');

// Solo residente y viewer (plan: módulo para usuarios)
router.get('/', authenticateToken, authorize('admin', 'resident', 'viewer'), carbonFootprintController.getCarbonFootprint);

module.exports = router;
