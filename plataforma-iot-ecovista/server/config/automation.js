/**
 * Intervalos de automatización (alineados con uplink AIS01-LB ~10 min)
 */
const TEN_MINUTES_MS = 10 * 60 * 1000;

module.exports = {
  /** Intervalo esperado entre uplinks del sensor (ms) */
  sensorUplinkIntervalMs: parseInt(process.env.SENSOR_UPLINK_INTERVAL_MS, 10) || TEN_MINUTES_MS,
  /** Tareas periódicas del servidor (alertas, salud LoRa) */
  automationIntervalMs: parseInt(process.env.AUTOMATION_INTERVAL_MS, 10) || TEN_MINUTES_MS,
  /** Panel / vista LoRa: refresco en cliente (ms) */
  dashboardPollMs: parseInt(process.env.DASHBOARD_POLL_MS, 10) || TEN_MINUTES_MS,
  /** Sensor "en línea" si visto dentro de N ms (por defecto 2.5× intervalo uplink) */
  loraOnlineThresholdMs:
    parseInt(process.env.LORA_ONLINE_THRESHOLD_MS, 10) ||
    Math.max(TEN_MINUTES_MS * 2.5, 25 * 60 * 1000),
  automationEnabled: process.env.AUTOMATION_ENABLED !== 'false',
  chirpstackMqttEnabled: process.env.CHIRPSTACK_MQTT_ENABLED !== 'false',
};
