/**
 * Notifications Controller — feed unificado
 */
const { AppError } = require('../middleware/errorHandler.middleware');
const {
  getUnifiedNotifications,
  markNotificationRead,
} = require('../services/notifications.service');

const getNotifications = async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit, 10) || 30;
    const isAdmin = req.user.role === 'admin';
    const data = await getUnifiedNotifications(req.user.id, isAdmin, limit);
    res.json(data);
  } catch (error) {
    next(error);
  }
};

const markRead = async (req, res, next) => {
  try {
    const { source, sourceId } = req.body;
    if (!source || !sourceId) {
      return next(new AppError('source y sourceId son requeridos', 400));
    }
    const ok = await markNotificationRead(req.user.id, source, parseInt(sourceId, 10));
    if (!ok && source !== 'alert_history') {
      return next(new AppError('No se pudo marcar como leída', 400));
    }
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getNotifications,
  markRead,
};
