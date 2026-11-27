const express = require('express');
const { authenticateToken } = require('../middleware/auth.middleware');
const ctrl = require('../controllers/collaboration.controller');

const router = express.Router();
router.use(authenticateToken);

router.get('/comments/:resourceType/:resourceId', ctrl.listComments);
router.post('/comments/:resourceType/:resourceId', ctrl.addComment);
router.get('/webhooks', ctrl.listWebhooks);
router.post('/webhooks', ctrl.createWebhook);

module.exports = router;
