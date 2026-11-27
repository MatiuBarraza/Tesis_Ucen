const { query } = require('../database');

async function findById(id) {
  const res = await query(
    `SELECT u.id, u.username, u.email, u.display_name, u.avatar_url, u.created_at, u.deleted_at
     FROM users u WHERE u.id = $1 AND u.deleted_at IS NULL`,
    [id]
  );
  return res.rows[0] || null;
}

async function findByUsername(username) {
  const res = await query(
    `SELECT * FROM users WHERE username = $1 AND deleted_at IS NULL`,
    [username]
  );
  return res.rows[0] || null;
}

async function listAll({ search = '', role = 'all', limit = 100, offset = 0 } = {}) {
  const params = [];
  let sql = `
    SELECT u.id, u.username, u.email, u.display_name, u.avatar_url, u.created_at,
           COALESCE(r.name, 'viewer') as role
    FROM users u
    LEFT JOIN user_roles ur ON ur.user_id = u.id
    LEFT JOIN roles r ON r.id = ur.role_id
    WHERE u.deleted_at IS NULL`;
  if (search) {
    params.push(`%${search}%`);
    sql += ` AND (u.username ILIKE $${params.length} OR u.email ILIKE $${params.length} OR u.display_name ILIKE $${params.length})`;
  }
  if (role !== 'all') {
    params.push(role);
    sql += ` AND r.name = $${params.length}`;
  }
  sql += ` ORDER BY u.display_name, u.username LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
  params.push(limit, offset);
  const res = await query(sql, params);
  return res.rows;
}

module.exports = { findById, findByUsername, listAll };
