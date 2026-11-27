const express = require('express');
const { authenticateToken, authorize } = require('../middleware/auth.middleware');
const ctrl = require('../controllers/reports-export.controller');

const router = express.Router();
router.use(authenticateToken);

router.get('/pdf', authorize('admin', 'resident', 'viewer'), ctrl.exportPdf);
router.get('/excel', authorize('admin', 'resident', 'viewer'), ctrl.exportExcel);
router.get('/scheduled', ctrl.listScheduled);
router.post('/scheduled', ctrl.createScheduled);

module.exports = router;
