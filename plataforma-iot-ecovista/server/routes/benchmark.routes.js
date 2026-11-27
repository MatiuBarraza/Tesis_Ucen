/**
 * Benchmark Routes - Comparativa entre zonas (Admin)
 */
const express = require('express');
const router = express.Router();
const benchmarkController = require('../controllers/benchmark.controller');
const { authenticateToken, authorize } = require('../middleware/auth.middleware');

router.get('/', authenticateToken, authorize('admin'), benchmarkController.getBenchmark);

module.exports = router;
