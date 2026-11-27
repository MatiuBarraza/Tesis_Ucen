/**
 * Audit Routes - Registro de auditoría
 */
const express = require('express');
const router = express.Router();
const auditController = require('../controllers/audit.controller');
const { authenticateToken, authorize } = require('../middleware/auth.middleware');

router.get('/', authenticateToken, authorize('admin'), auditController.getAuditLog);
router.get('/export', authenticateToken, authorize('admin'), auditController.exportAuditLog);

module.exports = router;
