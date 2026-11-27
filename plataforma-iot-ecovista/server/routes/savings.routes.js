/**
 * Savings Routes - Panel de ahorro acumulado
 */
const express = require('express');
const router = express.Router();
const savingsController = require('../controllers/savings.controller');
const { authenticateToken } = require('../middleware/auth.middleware');

router.get('/', authenticateToken, savingsController.getSavings);

module.exports = router;
