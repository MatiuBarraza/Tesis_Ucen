const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth.middleware');
const notificationsController = require('../controllers/notifications.controller');

router.get('/', authenticateToken, notificationsController.getNotifications);
router.post('/mark-read', authenticateToken, notificationsController.markRead);

module.exports = router;
