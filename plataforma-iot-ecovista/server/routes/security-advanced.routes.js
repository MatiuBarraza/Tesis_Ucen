const express = require('express');
const { authenticateToken } = require('../middleware/auth.middleware');
const ctrl = require('../controllers/security-advanced.controller');

const router = express.Router();
router.use(authenticateToken);

router.post('/totp/setup', ctrl.totpSetup);
router.post('/totp/enable', ctrl.totpEnable);
router.post('/totp/verify', ctrl.totpVerify);
router.get('/api-keys', ctrl.listKeys);
router.post('/api-keys', ctrl.createKey);

module.exports = router;
