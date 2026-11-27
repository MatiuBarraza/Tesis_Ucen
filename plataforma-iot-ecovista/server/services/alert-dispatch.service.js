const { query } = require('../database');
const logger = require('../utils/logger');

async function postWebhook(url, body, secret) {
  const headers = { 'Content-Type': 'application/json' };
  if (secret) headers['X-EcoVista-Signature'] = secret;
  const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`Webhook ${url} returned ${res.status}`);
  return true;
}

async function dispatchAlert(alert, channels = ['email']) {
  const { sendEmail } = require('./email.service');
  const results = [];
  for (const channel of channels) {
    try {
      if (channel === 'email' && alert.email) {
        await sendEmail({
          to: alert.email,
          subject: `[EcoVista] ${alert.title}`,
          text: alert.message,
          html: `<p><strong>${alert.title}</strong></p><p>${alert.message}</p>`,
        });
        results.push({ channel: 'email', ok: true });
      }
      if (channel === 'webhook' && alert.webhook_url) {
        await postWebhook(alert.webhook_url, {
          title: alert.title,
          message: alert.message,
          severity: alert.severity,
          timestamp: new Date().toISOString(),
        });
        results.push({ channel: 'webhook', ok: true });
      }
      if (channel === 'slack' && alert.slack_webhook) {
        await postWebhook(alert.slack_webhook, { text: `*${alert.title}*\n${alert.message}` });
        results.push({ channel: 'slack', ok: true });
      }
      if (channel === 'discord' && alert.discord_webhook) {
        await postWebhook(alert.discord_webhook, { content: `**${alert.title}**\n${alert.message}` });
        results.push({ channel: 'discord', ok: true });
      }
    } catch (err) {
      logger.error('Alert dispatch failed', { channel, error: err.message });
      results.push({ channel, ok: false, error: err.message });
    }
  }

  await query(
    `INSERT INTO alert_dispatch_log (alert_type, alert_id, channels, results, dispatched_at)
     VALUES ($1, $2, $3, $4, NOW())`,
    [alert.type || 'generic', alert.id || null, channels, JSON.stringify(results)]
  ).catch(() => {});

  return results;
}

async function getUserAlertRules(userId) {
  const res = await query(
    `SELECT * FROM user_alert_rules WHERE user_id = $1 AND is_active = true`,
    [userId]
  ).catch(() => ({ rows: [] }));
  return res.rows;
}

async function escalateUnacknowledgedAlerts() {
  const res = await query(
    `SELECT wa.*, u.email
     FROM water_alerts wa
     LEFT JOIN users u ON u.id = wa.assigned_user_id
     WHERE wa.acknowledged = false
       AND wa.triggered_at < NOW() - INTERVAL '30 minutes'
       AND (wa.escalated_at IS NULL OR wa.escalated_at < NOW() - INTERVAL '1 hour')
     LIMIT 20`
  ).catch(() => ({ rows: [] }));

  for (const row of res.rows) {
    await dispatchAlert({
      id: row.id,
      type: 'water_alert',
      title: `Escalamiento: alerta de agua #${row.id}`,
      message: `Alerta no atendida desde ${row.triggered_at}`,
      email: row.email,
      severity: 'critical',
    }, ['email']);
    await query(`UPDATE water_alerts SET escalated_at = NOW() WHERE id = $1`, [row.id]).catch(() => {});
  }
}

module.exports = { getUserAlertRules, dispatchAlert, escalateUnacknowledgedAlerts };
