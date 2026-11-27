/**
 * Puente MQTT ChirpStack → EcoVista (uplinks automáticos sin depender solo de HTTP)
 * Tópico por defecto: application/+/device/+/event/up
 */
const mqtt = require('mqtt');
const logger = require('../utils/logger');
const automation = require('../config/automation');
const { processChirpStackUplink, repairOrphanUplinkEvents } = require('./chirpstack-uplink.service');

let client = null;
let connected = false;

const getMqttUrl = () =>
  process.env.CHIRPSTACK_MQTT_URL || process.env.MQTT_BROKER_URL || 'mqtt://127.0.0.1:1883';

const getTopicFilter = () =>
  process.env.CHIRPSTACK_MQTT_TOPIC || 'application/+/device/+/event/up';

const parseUplinkPayload = (raw) => {
  if (!raw || !raw.length) return null;
  const text = raw.toString('utf8').trim();
  if (!text.startsWith('{')) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

const handleMessage = async (topic, payload) => {
  const body = parseUplinkPayload(payload);
  if (!body) return;

  // ChirpStack MQTT topic: application/{appId}/device/{devEui}/event/up
  const topicMatch = /^application\/([^/]+)\/device\/([^/]+)\/event\/up$/i.exec(topic || '');
  if (topicMatch) {
    body.deviceInfo = body.deviceInfo || {};
    if (!body.deviceInfo.applicationId) body.deviceInfo.applicationId = topicMatch[1];
    if (!body.deviceInfo.devEui && !body.devEui && !body.devEUI) {
      body.deviceInfo.devEui = topicMatch[2];
    }
  }

  try {
    const result = await processChirpStackUplink(body);
    if (result.body?.reason === 'inserted' || result.body?.reason === 'telemetry_only') {
      logger.debug('MQTT uplink procesado', { devEui: result.body.devEui, reason: result.body.reason });
    }
  } catch (err) {
    logger.error('Error procesando uplink MQTT', { message: err.message });
  }
};

const startChirpStackMqttBridge = () => {
  if (!automation.chirpstackMqttEnabled) {
    logger.info('Puente MQTT ChirpStack deshabilitado (CHIRPSTACK_MQTT_ENABLED=false)');
    return null;
  }

  const url = getMqttUrl();
  const topic = getTopicFilter();

  client = mqtt.connect(url, {
    reconnectPeriod: 5000,
    connectTimeout: 10000,
    clientId: `ecovista-mqtt-${process.pid}`,
  });

  client.on('connect', () => {
    connected = true;
    repairOrphanUplinkEvents().catch(() => {});
    client.subscribe(topic, { qos: 0 }, (err) => {
      if (err) {
        logger.error('MQTT: no se pudo suscribir', { topic, message: err.message });
        return;
      }
      logger.info('Puente MQTT ChirpStack activo', { url, topic });
    });
  });

  client.on('message', (topic, payload) => {
    handleMessage(topic, payload);
  });

  client.on('reconnect', () => {
    logger.warn('MQTT: reconectando…', { url });
  });

  client.on('error', (err) => {
    logger.warn('MQTT: error de conexión', { url, message: err.message });
  });

  client.on('close', () => {
    connected = false;
  });

  return client;
};

const stopChirpStackMqttBridge = () => {
  if (client) {
    client.end(true);
    client = null;
    connected = false;
  }
};

const getMqttBridgeStatus = () => ({
  enabled: automation.chirpstackMqttEnabled,
  connected,
  url: getMqttUrl(),
  topic: getTopicFilter(),
});

module.exports = {
  startChirpStackMqttBridge,
  stopChirpStackMqttBridge,
  getMqttBridgeStatus,
};
