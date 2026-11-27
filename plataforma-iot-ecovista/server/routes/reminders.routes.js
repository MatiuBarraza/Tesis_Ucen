const express = require('express');
const router = express.Router();
const remindersController = require('../controllers/reminders.controller');
const { authenticateToken } = require('../middleware/auth.middleware');

router.get('/', authenticateToken, remindersController.getMyReminders);
router.post('/', authenticateToken, remindersController.create);
router.patch('/:id/read', authenticateToken, remindersController.markAsRead);
router.delete('/:id', authenticateToken, remindersController.remove);

module.exports = router;
