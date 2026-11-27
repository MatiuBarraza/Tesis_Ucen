const express = require('express');
const router = express.Router();
const comparisonsController = require('../controllers/comparisons.controller');
const { authenticateToken } = require('../middleware/auth.middleware');

router.get('/compare', authenticateToken, comparisonsController.compare);

module.exports = router;
