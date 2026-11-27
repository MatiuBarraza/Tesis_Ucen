const express = require('express');
const { authenticateToken } = require('../middleware/auth.middleware');
const ctrl = require('../controllers/personalization.controller');

const router = express.Router();
router.use(authenticateToken);

router.get('/layout/:key?', ctrl.getLayout);
router.put('/layout/:key?', ctrl.saveLayout);
router.get('/notification-prefs', ctrl.getNotificationPrefs);
router.put('/notification-prefs', ctrl.saveNotificationPrefs);

module.exports = router;
