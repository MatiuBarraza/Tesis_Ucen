/**
 * IoT Devices Routes - Inventario IoT
 */
const express = require('express');
const router = express.Router();
const iotDevicesController = require('../controllers/iot-devices.controller');
const { authenticateToken, authorize } = require('../middleware/auth.middleware');

router.get('/', authenticateToken, authorize('admin'), iotDevicesController.getAll);
router.get('/:id', authenticateToken, authorize('admin'), iotDevicesController.getById);
router.post('/', authenticateToken, authorize('admin'), iotDevicesController.create);
router.put('/:id', authenticateToken, authorize('admin'), iotDevicesController.update);
router.delete('/:id', authenticateToken, authorize('admin'), iotDevicesController.remove);
router.patch('/:id/status', authenticateToken, authorize('admin'), iotDevicesController.updateStatus);
router.patch('/:id/firmware', authenticateToken, authorize('admin'), iotDevicesController.updateFirmware);

module.exports = router;
