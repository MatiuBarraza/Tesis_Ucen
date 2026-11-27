/**
 * Alerts Controller - Umbrales y historial de alertas
 */
const { query } = require('../database');
const { AppError } = require('../middleware/errorHandler.middleware');
const { runAlertThresholdEvaluation } = require('../services/alerts-evaluation.service');

/**
 * GET /api/alerts/thresholds - Listar umbrales (Admin)
 */
const getThresholds = async (req, res, next) => {
  try {
    const result = await query(`
      SELECT at.*, s.name as sensor_name, s.type as sensor_type, s.unit as sensor_unit
      FROM alert_thresholds at
      LEFT JOIN sensors s ON at.sensor_id = s.id
      LEFT JOIN users u ON at.user_id = u.id
      WHERE at.is_active = true
      ORDER BY at.created_at DESC
    `);
    res.json({ thresholds: result.rows });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/alerts/thresholds - Crear umbral (Admin)
 */
const createThreshold = async (req, res, next) => {
  try {
    const { sensor_id, user_id, threshold_type, value_limit, unit } = req.body;
    const created_by = req.user.id;

    if (!sensor_id && !user_id) {
      return next(new AppError('Debe especificar sensor_id o user_id', 400));
    }
    const val = parseFloat(value_limit);
    if (isNaN(val) || val < 0) {
      return next(new AppError('value_limit debe ser un número positivo', 400));
    }

    const result = await query(
      `INSERT INTO alert_thresholds (sensor_id, user_id, threshold_type, value_limit, unit, created_by)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [sensor_id || null, user_id || null, threshold_type || 'daily', val, unit || 'kWh', created_by]
    );

    res.status(201).json({ threshold: result.rows[0] });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/alerts/thresholds/:id - Eliminar umbral (Admin)
 */
const deleteThreshold = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const result = await query('DELETE FROM alert_thresholds WHERE id = $1 RETURNING id', [id]);
    if (result.rows.length === 0) {
      return next(new AppError('Umbral no encontrado', 404));
    }
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/alerts/history - Historial de alertas disparadas (Admin)
 */
const getAlertHistory = async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const result = await query(`
      SELECT ah.*, s.name as sensor_name, s.type as sensor_type
      FROM alert_history ah
      LEFT JOIN sensors s ON ah.sensor_id = s.id
      ORDER BY ah.triggered_at DESC
      LIMIT $1
    `, [limit]);
    res.json({ alerts: result.rows });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/alerts/evaluate - Evaluar umbrales (Admin o cron)
 */
const evaluateThresholds = async (req, res, next) => {
  try {
    const { evaluated } = await runAlertThresholdEvaluation();
    res.json({ evaluated, message: 'Evaluación completada' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getThresholds,
  createThreshold,
  deleteThreshold,
  getAlertHistory,
  evaluateThresholds
};
