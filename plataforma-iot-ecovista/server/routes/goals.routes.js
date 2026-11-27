/**
 * Goals Routes - Metas de ahorro y gamificación
 */
const express = require('express');
const router = express.Router();
const goalsController = require('../controllers/goals.controller');
const { authenticateToken, authorize } = require('../middleware/auth.middleware');

// Solo residente y viewer (plan: metas de ahorro para usuarios)
router.get('/', authenticateToken, authorize('resident', 'viewer'), goalsController.getGoals);
router.get('/progress', authenticateToken, authorize('resident', 'viewer'), goalsController.getGoalsProgress);
router.post('/', authenticateToken, authorize('resident', 'viewer'), goalsController.createGoal);
router.delete('/:id', authenticateToken, authorize('resident', 'viewer'), goalsController.deleteGoal);

module.exports = router;
