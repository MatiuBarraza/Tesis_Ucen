/**
 * Health Routes
 */
const express = require('express');
const router = express.Router();
const healthController = require('../controllers/health.controller');

router.get('/', healthController.getHealth);
router.post('/reset-admin', healthController.resetAdminForE2E);

module.exports = router;
