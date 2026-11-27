const { query } = require('../database');

async function getLayout(req, res, next) {
  try {
    const key = req.params.key || 'default';
    const res2 = await query(
      `SELECT layout_json, updated_at FROM user_dashboard_layouts WHERE user_id = $1 AND layout_key = $2`,
      [req.user.id, key]
    ).catch(() => ({ rows: [] }));
    res.json({ success: true, layout: res2.rows[0]?.layout_json || null });
  } catch (err) {
    next(err);
  }
}

async function saveLayout(req, res, next) {
  try {
    const key = req.params.key || 'default';
    const { layout } = req.body;
    await query(
      `INSERT INTO user_dashboard_layouts (user_id, layout_key, layout_json, updated_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (user_id, layout_key) DO UPDATE SET layout_json = $3, updated_at = NOW()`,
      [req.user.id, key, JSON.stringify(layout)]
    );
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}

async function getNotificationPrefs(req, res, next) {
  try {
    const res2 = await query(
      `SELECT * FROM user_notification_prefs WHERE user_id = $1`,
      [req.user.id]
    ).catch(() => ({ rows: [] }));
    res.json({ success: true, prefs: res2.rows[0] || { email_enabled: true, push_enabled: false } });
  } catch (err) {
    next(err);
  }
}

async function saveNotificationPrefs(req, res, next) {
  try {
    const { email_enabled, push_enabled, webhook_enabled, prefs_json } = req.body;
    await query(
      `INSERT INTO user_notification_prefs (user_id, email_enabled, push_enabled, webhook_enabled, prefs_json)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id) DO UPDATE SET
         email_enabled = $2, push_enabled = $3, webhook_enabled = $4, prefs_json = $5`,
      [req.user.id, email_enabled ?? true, push_enabled ?? false, webhook_enabled ?? false, JSON.stringify(prefs_json || {})]
    );
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}

module.exports = { getLayout, saveLayout, getNotificationPrefs, saveNotificationPrefs };
