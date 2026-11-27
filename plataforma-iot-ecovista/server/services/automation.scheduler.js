/**
 * Tareas automáticas del servidor (cada 10 min por defecto)
 */
const { query } = require('../database');
const logger = require('../utils/logger');
const automation = require('../config/automation');
const { runAlertThresholdEvaluation } = require('./alerts-evaluation.service');
const { runWaterAlertDetection } = require('./water-alerts.service');
const { getMqttBridgeStatus } = require('./chirpstack-mqtt-bridge.service');
const { escalateUnacknowledgedAlerts } = require('./alert-dispatch.service');
const { runScheduledReports } = require('../controllers/reports-export.controller');
const { syncElectricityOnlineHeartbeat } = require('../utils/electricity-online-sync.util');

let intervalHandle = null;

const refreshSustainabilityDaily = async () => {
  try {
    await query(`
      INSERT INTO sustainability_daily (day, total_kwh, total_water_liters, co2e_kg)
      SELECT DATE_TRUNC('day', sr.timestamp)::date AS day,
             SUM(CASE WHEN s.type = 'electricity' THEN sr.value ELSE 0 END) AS total_kwh,
             SUM(CASE WHEN s.type = 'water_gray' THEN sr.value ELSE 0 END) AS total_water_liters,
             0 AS co2e_kg
      FROM sensor_readings sr
      JOIN sensors s ON s.id = sr.sensor_id
      WHERE sr.timestamp >= NOW() - INTERVAL '7 days'
      GROUP BY 1
      ON CONFLICT (day) DO UPDATE SET
        total_kwh = EXCLUDED.total_kwh,
        total_water_liters = EXCLUDED.total_water_liters,
        updated_at = CURRENT_TIMESTAMP
    `);
  } catch (err) {
    if (err.code !== '42P01') {
      logger.warn('No se pudo refrescar sustainability_daily', { message: err.message });
    }
  }
};

const checkStaleLoraSensors = async () => {
  const thresholdMs = automation.loraOnlineThresholdMs;
  const result = await query(
    `SELECT id, name, type, dev_eui, lora_last_seen_at
     FROM sensors
     WHERE is_active = true AND dev_eui IS NOT NULL AND type <> 'electricity'`
  );

  const stale = [];
  const now = Date.now();
  for (const row of result.rows) {
    if (!row.lora_last_seen_at) {
      stale.push({ id: row.id, name: row.name, reason: 'never_seen' });
      continue;
    }
    const age = now - new Date(row.lora_last_seen_at).getTime();
    if (age > thresholdMs) {
      stale.push({
        id: row.id,
        name: row.name,
        minutesSinceLastUplink: Math.round(age / 60000),
      });
    }
  }

  if (stale.length > 0) {
    logger.warn('Sensores LoRa sin uplink reciente', {
      count: stale.length,
      thresholdMinutes: Math.round(thresholdMs / 60000),
      sensors: stale.slice(0, 5),
    });
  }

  return { staleCount: stale.length, stale };
};

const runAutomationCycle = async () => {
  try {
    await syncElectricityOnlineHeartbeat();
    const alerts = await runAlertThresholdEvaluation();
    const waterAlerts = await runWaterAlertDetection();
    const lora = await checkStaleLoraSensors();
    await refreshSustainabilityDaily();
    await query('REFRESH MATERIALIZED VIEW CONCURRENTLY mv_daily_consumption').catch(() =>
      query('REFRESH MATERIALIZED VIEW mv_daily_consumption').catch(() => {})
    );
    await escalateUnacknowledgedAlerts();
    await runScheduledReports();
    const mqtt = getMqttBridgeStatus();
    logger.info('Ciclo de automatización completado', {
      alertsTriggered: alerts.evaluated,
      waterAlertsDetected: waterAlerts.detected,
      staleLoraSensors: lora.staleCount,
      mqttConnected: mqtt.connected,
    });
  } catch (err) {
    logger.error('Error en ciclo de automatización', { message: err.message });
  }
};

const startAutomationScheduler = () => {
  if (!automation.automationEnabled) {
    logger.info('Scheduler de automatización deshabilitado (AUTOMATION_ENABLED=false)');
    return;
  }

  const ms = automation.automationIntervalMs;
  runAutomationCycle();
  intervalHandle = setInterval(runAutomationCycle, ms);
  logger.info('Scheduler de automatización iniciado', {
    intervalMinutes: Math.round(ms / 60000),
  });
};

const stopAutomationScheduler = () => {
  if (intervalHandle) {
    clearInterval(intervalHandle);
    intervalHandle = null;
  }
};

module.exports = {
  startAutomationScheduler,
  stopAutomationScheduler,
  runAutomationCycle,
  checkStaleLoraSensors,
};
