/**
 * Water Alerts Controller
 */
const { AppError } = require('../middleware/errorHandler.middleware');
const {
  runWaterAlertDetection,
  listWaterAlerts,
  acknowledgeWaterAlert,
} = require('../services/water-alerts.service');

const getWaterAlerts = async (req, res, next) => {
  try {
    const { acknowledged, type, limit } = req.query;
    const alerts = await listWaterAlerts({ acknowledged, type, limit });
    const activeCount = alerts.filter((a) => !a.acknowledged).length;
    res.json({ alerts, activeCount, total: alerts.length });
  } catch (error) {
    next(error);
  }
};

const acknowledgeAlert = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isFinite(id)) return next(new AppError('ID inválido', 400));
    const updated = await acknowledgeWaterAlert(id);
    if (!updated) return next(new AppError('Alerta no encontrada', 404));
    res.json({ success: true, alert: updated });
  } catch (error) {
    next(error);
  }
};

const evaluateWaterAlerts = async (req, res, next) => {
  try {
    const result = await runWaterAlertDetection();
    res.json({ ...result, message: 'Evaluación de alertas de agua completada' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getWaterAlerts,
  acknowledgeAlert,
  evaluateWaterAlerts,
};
