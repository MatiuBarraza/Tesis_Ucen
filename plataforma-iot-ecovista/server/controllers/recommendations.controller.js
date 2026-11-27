/**
 * Recommendations Controller
 * Recomendaciones centralizadas por usuario (tabla recommendations).
 */
const { query } = require('../database');
const { AppError } = require('../middleware/errorHandler.middleware');
const { generateSmartRecommendations } = require('../services/recommendation-engine.service');

const getRecommendations = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;

    const params = [];
    let whereClause = '';
    if (userRole !== 'admin') {
      params.push(userId);
      whereClause = 'WHERE r.user_id = $1';
    }

    const result = await query(
      `SELECT r.id, r.title, r.description, r.type, r.created_at,
              u.username as created_by_username, COALESCE(r.is_read, false) as is_read
       FROM recommendations r
       LEFT JOIN users u ON r.created_by = u.id
       ${whereClause}
       ORDER BY r.created_at DESC`,
      params
    );

    res.json({ recommendations: result.rows });
  } catch (error) {
    next(error);
  }
};

const markAsRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    const whereRole = userRole === 'admin' ? 'id = $1' : 'id = $1 AND user_id = $2';
    const result = await query(
      `
      UPDATE recommendations SET is_read = true, updated_at = CURRENT_TIMESTAMP
      WHERE ${whereRole}
      RETURNING id, title, description, created_at, created_by, is_read
    `,
      userRole === 'admin' ? [parseInt(id, 10)] : [parseInt(id, 10), userId]
    );
    if (result.rows.length === 0) return next(new AppError('Recomendación no encontrada', 404));
    const row = result.rows[0];
    const creator = await query('SELECT username FROM users WHERE id = $1', [row.created_by]);
    res.json({
      recommendation: {
        id: row.id,
        title: row.title,
        description: row.description,
        is_read: true,
        created_by_username: creator.rows[0]?.username
      }
    });
  } catch (error) {
    next(error);
  }
};

const generateRecommendations = async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') {
      return next(new AppError('Solo administradores pueden generar recomendaciones inteligentes', 403));
    }
    const items = await generateSmartRecommendations();
    res.json({ recommendations: items, generated: items.length });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getRecommendations,
  markAsRead,
  generateRecommendations,
};
