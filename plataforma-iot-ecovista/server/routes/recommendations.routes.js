/**
 * Recommendations Routes
 * Solo envíos del admin a departamentos (GET y marcar leído).
 * Importante: esta ruta debe estar antes de /api (sensors) en server.js.
 */
const express = require('express');
const router = express.Router();
const recommendationsController = require('../controllers/recommendations.controller');
const { authenticateToken, authorize } = require('../middleware/auth.middleware');

router.post('/generate', authenticateToken, authorize('admin'), recommendationsController.generateRecommendations);
router.put('/:id/read', authenticateToken, recommendationsController.markAsRead);
router.get('/', authenticateToken, recommendationsController.getRecommendations);

module.exports = router;
