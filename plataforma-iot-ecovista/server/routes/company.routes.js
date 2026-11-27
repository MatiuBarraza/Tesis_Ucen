/**
 * Company Settings Routes (Gestión de empresa - solo admin)
 */
const express = require('express');
const router = express.Router();
const companyController = require('../controllers/company.controller');
const { authenticateToken, authorize } = require('../middleware/auth.middleware');

// Diagnóstico: GET /api/company/ping (sin auth) para verificar que la ruta existe
router.get('/ping', (req, res) => res.json({ ok: true, message: 'company API' }));

router.get('/settings',
  authenticateToken,
  authorize('admin'),
  companyController.getSettings
);

router.put('/settings',
  authenticateToken,
  authorize('admin'),
  companyController.updateSettings
);

module.exports = router;
