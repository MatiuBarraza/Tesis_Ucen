/**
 * Centro de notificaciones unificado
 */
const { query } = require('../database');
const { acknowledgeWaterAlert } = require('./water-alerts.service');

const SEVERITY = {
  fuga: 'critical',
  consumo_alto: 'warning',
  anomalia: 'warning',
  threshold: 'warning',
  recommendation: 'info',
};

async function getUnifiedNotifications(userId, isAdmin, limit = 30) {
  const items = [];

  const recs = await query(
    `SELECT id, title, description, type, created_at, is_read
     FROM recommendations
     WHERE user_id = $1 AND is_read = false
     ORDER BY created_at DESC
     LIMIT $2`,
    [userId, limit]
  );
  recs.rows.forEach((r) => {
    items.push({
      id: `rec-${r.id}`,
      source: 'recommendation',
      sourceId: r.id,
      type: r.type || 'general',
      title: r.title,
      message: r.description,
      severity: SEVERITY.recommendation,
      created_at: r.created_at,
      read: r.is_read,
    });
  });

  if (isAdmin) {
    const alerts = await query(
      `SELECT ah.id, ah.value_observed, ah.limit_value, ah.triggered_at, s.name as sensor_name, s.type as sensor_type
       FROM alert_history ah
       LEFT JOIN sensors s ON ah.sensor_id = s.id
       ORDER BY ah.triggered_at DESC
       LIMIT $1`,
      [Math.min(limit, 15)]
    );
    alerts.rows.forEach((a) => {
      items.push({
        id: `ah-${a.id}`,
        source: 'alert_history',
        sourceId: a.id,
        type: 'threshold',
        title: `Umbral superado — ${a.sensor_name || 'Sensor'}`,
        message: `Valor observado: ${a.value_observed} (límite: ${a.limit_value})`,
        severity: SEVERITY.threshold,
        created_at: a.triggered_at,
        read: false,
      });
    });
  }

  try {
    const water = await query(
      `SELECT wa.id, wa.type, wa.observed_value, wa.threshold_value, wa.triggered_at, wa.acknowledged, s.name as sensor_name
       FROM water_alerts wa
       LEFT JOIN sensors s ON wa.sensor_id = s.id
       WHERE wa.acknowledged = false
       ORDER BY wa.triggered_at DESC
       LIMIT $1`,
      [Math.min(limit, 15)]
    );
    water.rows.forEach((w) => {
      const typeLabels = { fuga: 'Posible fuga detectada', consumo_alto: 'Consumo de agua elevado', anomalia: 'Anomalía de consumo' };
      items.push({
        id: `wa-${w.id}`,
        source: 'water_alert',
        sourceId: w.id,
        type: w.type,
        title: typeLabels[w.type] || 'Alerta de agua',
        message: `${w.sensor_name || 'Sensor'}: ${w.observed_value} L (umbral ref. ${w.threshold_value ?? '—'})`,
        severity: SEVERITY[w.type] || 'warning',
        created_at: w.triggered_at,
        read: w.acknowledged,
      });
    });
  } catch (err) {
    if (err.code !== '42P01') throw err;
  }

  items.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  const unreadCount = items.filter((i) => !i.read).length;
  return { notifications: items.slice(0, limit), unreadCount };
}

async function markNotificationRead(userId, source, sourceId) {
  if (source === 'recommendation') {
    await query(
      `UPDATE recommendations SET is_read = true WHERE id = $1 AND user_id = $2`,
      [sourceId, userId]
    );
    return true;
  }
  if (source === 'water_alert') {
    await acknowledgeWaterAlert(sourceId);
    return true;
  }
  return false;
}

module.exports = {
  getUnifiedNotifications,
  markNotificationRead,
};
