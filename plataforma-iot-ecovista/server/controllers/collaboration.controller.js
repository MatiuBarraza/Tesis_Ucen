const { query } = require('../database');

async function listComments(req, res, next) {
  try {
    const { resourceType, resourceId } = req.params;
    const res2 = await query(
      `SELECT c.*, u.display_name, u.username
       FROM resource_comments c
       JOIN users u ON u.id = c.user_id
       WHERE c.resource_type = $1 AND c.resource_id = $2
       ORDER BY c.created_at DESC`,
      [resourceType, resourceId]
    ).catch(() => ({ rows: [] }));
    res.json({ success: true, comments: res2.rows });
  } catch (err) {
    next(err);
  }
}

async function addComment(req, res, next) {
  try {
    const { resourceType, resourceId } = req.params;
    const { body, mentions } = req.body;
    const ins = await query(
      `INSERT INTO resource_comments (user_id, resource_type, resource_id, body, mentions)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [req.user.id, resourceType, resourceId, body, JSON.stringify(mentions || [])]
    );
    res.status(201).json({ success: true, comment: ins.rows[0] });
  } catch (err) {
    next(err);
  }
}

async function listWebhooks(req, res, next) {
  try {
    const res2 = await query(
      `SELECT id, url, events, is_active, created_at FROM webhooks WHERE user_id = $1`,
      [req.user.id]
    ).catch(() => ({ rows: [] }));
    res.json({ success: true, webhooks: res2.rows });
  } catch (err) {
    next(err);
  }
}

async function createWebhook(req, res, next) {
  try {
    const { url, events, secret } = req.body;
    const ins = await query(
      `INSERT INTO webhooks (user_id, url, events, secret) VALUES ($1, $2, $3, $4) RETURNING id, url, events, is_active`,
      [req.user.id, url, JSON.stringify(events || ['alert:new']), secret || null]
    );
    res.status(201).json({ success: true, webhook: ins.rows[0] });
  } catch (err) {
    next(err);
  }
}

module.exports = { listComments, addComment, listWebhooks, createWebhook };
