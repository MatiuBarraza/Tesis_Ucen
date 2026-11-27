/**
 * User Reminders Controller
 */
const { query } = require('../database');
const { AppError } = require('../middleware/errorHandler.middleware');

const getMyReminders = async (req, res, next) => {
  try {
    const result = await query(
      `SELECT * FROM user_reminders WHERE user_id = $1 ORDER BY reminder_at DESC LIMIT 50`,
      [req.user.id]
    );
    res.json({ reminders: result.rows });
  } catch (error) {
    next(error);
  }
};

const create = async (req, res, next) => {
  try {
    const { title, description, reminder_at, type } = req.body;
    if (!title || !reminder_at) return next(new AppError('Título y fecha son requeridos', 400));
    const result = await query(
      `INSERT INTO user_reminders (user_id, title, description, reminder_at, type)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [req.user.id, title, description || null, reminder_at, type || 'manual']
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
};

const markAsRead = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id);
    const result = await query(
      `UPDATE user_reminders SET is_read = true WHERE id = $1 AND user_id = $2 RETURNING *`,
      [id, req.user.id]
    );
    if (result.rows.length === 0) return next(new AppError('Recordatorio no encontrado', 404));
    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
};

const remove = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id);
    const result = await query('DELETE FROM user_reminders WHERE id = $1 AND user_id = $2 RETURNING id', [id, req.user.id]);
    if (result.rows.length === 0) return next(new AppError('Recordatorio no encontrado', 404));
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};

module.exports = { getMyReminders, create, markAsRead, remove };
