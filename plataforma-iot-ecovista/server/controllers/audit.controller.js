/**
 * Audit Controller - Registro de auditoría (solo admin)
 */
const { query } = require('../database');
const { AppError } = require('../middleware/errorHandler.middleware');

/**
 * GET /api/audit - Listar registros de auditoría
 */
const getAuditLog = async (req, res, next) => {
  try {
    const { entity, userId, from, to, action, page = 1, perPage = 50 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(perPage);
    const limit = Math.min(parseInt(perPage) || 50, 100);

    const conditions = [];
    const params = [];
    let paramIndex = 1;

    if (entity) {
      conditions.push(`a.entity = $${paramIndex}`);
      params.push(entity);
      paramIndex++;
    }
    if (userId) {
      conditions.push(`a.user_id = $${paramIndex}`);
      params.push(parseInt(userId));
      paramIndex++;
    }
    if (action) {
      conditions.push(`a.action = $${paramIndex}`);
      params.push(action);
      paramIndex++;
    }
    if (from) {
      conditions.push(`a.created_at >= $${paramIndex}`);
      params.push(from);
      paramIndex++;
    }
    if (to) {
      conditions.push(`a.created_at <= $${paramIndex}`);
      params.push(to);
      paramIndex++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countResult = await query(
      `SELECT COUNT(*)::int AS total FROM audit_log a ${whereClause}`,
      params
    );
    const total = countResult.rows[0]?.total ?? 0;

    params.push(limit, offset);
    const result = await query(
      `SELECT a.id, a.user_id, a.action, a.entity, a.entity_id, a.old_values, a.new_values,
              a.ip_address, a.created_at,
              u.username, u.display_name
       FROM audit_log a
       LEFT JOIN users u ON u.id = a.user_id
       ${whereClause}
       ORDER BY a.created_at DESC
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      params
    );

    res.json({
      auditLog: result.rows,
      pagination: { page: parseInt(page), perPage: limit, total }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/audit/export - Exportar auditoría como CSV (solo admin)
 */
const exportAuditLog = async (req, res, next) => {
  try {
    const { entity, userId, from, to, action } = req.query;
    const conditions = [];
    const params = [];
    let paramIndex = 1;

    if (entity) { conditions.push(`a.entity = $${paramIndex++}`); params.push(entity); }
    if (userId) { conditions.push(`a.user_id = $${paramIndex++}`); params.push(parseInt(userId)); }
    if (action) { conditions.push(`a.action = $${paramIndex++}`); params.push(action); }
    if (from) { conditions.push(`a.created_at >= $${paramIndex++}`); params.push(from); }
    if (to) { conditions.push(`a.created_at <= $${paramIndex++}`); params.push(to); }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await query(
      `SELECT a.id, a.user_id, u.username, a.action, a.entity, a.entity_id, a.ip_address, a.created_at
       FROM audit_log a LEFT JOIN users u ON u.id = a.user_id
       ${whereClause} ORDER BY a.created_at DESC LIMIT 5000`,
      params
    );

    const headers = ['id', 'user_id', 'username', 'action', 'entity', 'entity_id', 'ip_address', 'created_at'];
    const rows = result.rows.map(r => headers.map(h => (r[h] ?? '')).join(','));
    const csv = [headers.join(','), ...rows].join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=audit_log.csv');
    res.send('\uFEFF' + csv);
  } catch (error) {
    next(error);
  }
};

module.exports = { getAuditLog, exportAuditLog };
