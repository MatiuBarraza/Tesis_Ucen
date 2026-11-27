/**
 * Red LoRa — salud, inventario ChirpStack y últimos uplinks
 */
const { query } = require('../database');
const automation = require('../config/automation');
const { getMqttBridgeStatus } = require('../services/chirpstack-mqtt-bridge.service');
const {
  fetchChirpStackInventory,
  normalizeDevEui,
  isOnline,
} = require('../services/chirpstack-api.service');
const { resolveSensorOnline } = require('../utils/electricity-online-sync.util');

const loadTelemetryByDevEui = async () => {
  const result = await query(
    `SELECT s.id, s.name, s.type, s.unit, s.location, s.dev_eui, s.is_active,
            s.lora_last_rssi, s.lora_last_snr, s.lora_last_seen_at,
            s.last_meter_reading,
            lr.last_value,
            (SELECT COUNT(*)::int FROM lora_uplink_events e
             WHERE e.received_at > NOW() - INTERVAL '24 hours'
               AND (e.sensor_id = s.id OR UPPER(TRIM(e.dev_eui)) = UPPER(TRIM(s.dev_eui)))
            ) AS uplinks_24h
     FROM sensors s
     LEFT JOIN LATERAL (
       SELECT r.value AS last_value
       FROM sensor_readings r
       WHERE r.sensor_id = s.id
       ORDER BY r.timestamp DESC
       LIMIT 1
     ) lr ON true
     WHERE s.dev_eui IS NOT NULL`
  );

  const map = new Map();
  result.rows.forEach((row) => {
    const key = normalizeDevEui(row.dev_eui);
    if (!key) return;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(row);
  });
  return map;
};

const sensorRowToFields = (row) => {
  const lastValue =
    row.last_meter_reading != null ? Number(row.last_meter_reading)
    : row.last_value != null ? Number(row.last_value)
    : null;
  const localLastSeen = row.lora_last_seen_at ? new Date(row.lora_last_seen_at).toISOString() : null;
  return {
    sensorId: row.id,
    sensorType: row.type,
    unit: row.unit,
    location: row.location,
    name: row.name,
    rssi: row.lora_last_rssi,
    snr: row.lora_last_snr != null ? Number(row.lora_last_snr) : null,
    lastValue,
    uplinks24h: row.uplinks_24h ?? 0,
    localLastSeen,
    localOnline: resolveSensorOnline(row),
  };
};

const enrichDeviceWithTelemetry = (device, telemetryByEui) => {
  const rows = telemetryByEui.get(normalizeDevEui(device.devEui || device.id)) || [];
  if (rows.length === 0) return [device];

  return rows.map((row) => {
    const fields = sensorRowToFields(row);
    const devEui = normalizeDevEui(device.devEui || device.id);
    return {
      ...device,
      id: `${devEui}:${row.type}`,
      devEui,
      name: row.name || device.name,
      sensorId: fields.sensorId,
      sensorType: fields.sensorType,
      unit: fields.unit,
      location: device.location || fields.location,
      rssi: fields.rssi,
      snr: fields.snr,
      lastValue: fields.lastValue,
      uplinks24h: fields.uplinks24h,
      online: device.online || fields.localOnline,
      lastSeenAt: device.lastSeenAt || fields.localLastSeen,
    };
  });
};

const buildLocalDeviceFromRow = (row) => {
  const devEui = normalizeDevEui(row.dev_eui);
  const fields = sensorRowToFields(row);
  return {
    id: `${devEui}:${row.type}`,
    devEui,
    name: row.name || devEui,
    kind: 'device',
    online: fields.localOnline,
    lastSeenAt: fields.localLastSeen,
    location: row.location,
    applicationName: null,
    deviceProfileName: null,
    source: 'local',
    sensorId: fields.sensorId,
    sensorType: fields.sensorType,
    unit: fields.unit,
    rssi: fields.rssi,
    snr: fields.snr,
    lastValue: fields.lastValue,
    uplinks24h: fields.uplinks24h,
  };
};

/** Asegura una tarjeta por fila en sensors (agua + electricidad con mismo DevEUI). */
const mergeMissingLocalSensors = (devices, telemetryByEui) => {
  const seen = new Set(
    devices.map((d) => `${normalizeDevEui(d.devEui || d.id)}:${d.sensorType || ''}`)
  );
  const merged = [...devices];
  telemetryByEui.forEach((rows) => {
    rows.forEach((row) => {
      const key = `${normalizeDevEui(row.dev_eui)}:${row.type}`;
      if (seen.has(key)) return;
      merged.push(buildLocalDeviceFromRow(row));
      seen.add(key);
    });
  });
  return merged;
};

const getLoraInventory = async (req, res, next) => {
  try {
    const [chirpstack, telemetryByEui, recent, uplinks24hResult] = await Promise.all([
      fetchChirpStackInventory(),
      loadTelemetryByDevEui(),
      query(
        `SELECT e.id, e.dev_eui, e.sensor_id, e.f_cnt, e.rssi, e.snr, e.received_at, e.decoded,
                COALESCE(s.name, s2.name) AS sensor_name,
                COALESCE(s.type, s2.type) AS sensor_type
         FROM lora_uplink_events e
         LEFT JOIN sensors s ON s.id = e.sensor_id
         LEFT JOIN sensors s2 ON e.sensor_id IS NULL
           AND UPPER(TRIM(s2.dev_eui)) = UPPER(TRIM(e.dev_eui))
         ORDER BY e.received_at DESC
         LIMIT 50`
      ),
      query(
        `SELECT COUNT(*)::int AS total FROM lora_uplink_events
         WHERE received_at > NOW() - INTERVAL '24 hours'`
      ),
    ]);

    let gateways = chirpstack.gateways || [];
    let devices = (chirpstack.devices || []).flatMap((d) =>
      enrichDeviceWithTelemetry(d, telemetryByEui)
    );

    devices = mergeMissingLocalSensors(devices, telemetryByEui);

    const gatewaysOnline = gateways.filter((g) => g.online).length;
    const devicesOnline = devices.filter((d) => d.online).length;
    const uplinks24h = uplinks24hResult.rows[0]?.total ?? devices.reduce((acc, d) => acc + (d.uplinks24h || 0), 0);

    return res.json({
      summary: {
        gatewaysOnline,
        gatewaysTotal: gateways.length,
        devicesOnline,
        devicesTotal: devices.length,
        uplinks24h,
        chirpstackConnected: chirpstack.connected,
        chirpstackConfigured: chirpstack.configured,
      },
      chirpstack: {
        configured: chirpstack.configured,
        connected: chirpstack.connected,
        error: chirpstack.error,
      },
      gateways,
      devices,
      recentUplinks: recent.rows,
      automation: {
        onlineThresholdMinutes: Math.round(automation.loraOnlineThresholdMs / 60000),
        mqtt: getMqttBridgeStatus(),
      },
    });
  } catch (error) {
    if (error.code === '42P01') {
      const chirpstack = await fetchChirpStackInventory();
      return res.json({
        summary: {
          gatewaysOnline: chirpstack.gateways.filter((g) => g.online).length,
          gatewaysTotal: chirpstack.gateways.length,
          devicesOnline: chirpstack.devices.filter((d) => d.online).length,
          devicesTotal: chirpstack.devices.length,
          uplinks24h: 0,
          chirpstackConnected: chirpstack.connected,
          chirpstackConfigured: chirpstack.configured,
        },
        chirpstack: {
          configured: chirpstack.configured,
          connected: chirpstack.connected,
          error: chirpstack.error,
        },
        gateways: chirpstack.gateways,
        devices: chirpstack.devices,
        recentUplinks: [],
        notice: 'Tablas LoRA no creadas; telemetría local no disponible.',
        automation: {
          onlineThresholdMinutes: Math.round(automation.loraOnlineThresholdMs / 60000),
          mqtt: getMqttBridgeStatus(),
        },
      });
    }
    return next(error);
  }
};

const getLoraHealth = async (req, res, next) => {
  try {
    const withDeveui = await query(
      `SELECT s.id, s.name, s.type, s.unit, s.location, s.is_active, s.dev_eui,
              s.lora_last_rssi, s.lora_last_snr, s.lora_last_seen_at,
              s.last_meter_reading,
              lr.last_value, lr.last_value_at,
        (SELECT COUNT(*)::int FROM lora_uplink_events e
         WHERE e.received_at > NOW() - INTERVAL '24 hours'
           AND (e.sensor_id = s.id OR UPPER(TRIM(e.dev_eui)) = UPPER(TRIM(s.dev_eui)))
        ) AS uplinks_24h
       FROM sensors s
       LEFT JOIN LATERAL (
         SELECT r.value AS last_value, r.timestamp AS last_value_at
         FROM sensor_readings r
         WHERE r.sensor_id = s.id
         ORDER BY r.timestamp DESC
         LIMIT 1
       ) lr ON true
       WHERE s.dev_eui IS NOT NULL
       ORDER BY s.type, s.name`
    );

    const withoutDeveui = await query(
      `SELECT id, name, type, unit, location, is_active FROM sensors
       WHERE dev_eui IS NULL AND is_active = true
       ORDER BY type, name`
    );

    const recent = await query(
      `SELECT e.id, e.dev_eui, e.sensor_id, e.f_cnt, e.rssi, e.snr, e.received_at, e.decoded,
              COALESCE(s.name, s2.name) AS sensor_name,
              COALESCE(s.type, s2.type) AS sensor_type
       FROM lora_uplink_events e
       LEFT JOIN sensors s ON s.id = e.sensor_id
       LEFT JOIN sensors s2 ON e.sensor_id IS NULL
         AND UPPER(TRIM(s2.dev_eui)) = UPPER(TRIM(e.dev_eui))
       ORDER BY e.received_at DESC
       LIMIT 50`
    );

    const uplinks24hResult = await query(
      `SELECT COUNT(*)::int AS total FROM lora_uplink_events
       WHERE received_at > NOW() - INTERVAL '24 hours'`
    );

    const anyEvent = await query(`SELECT 1 FROM lora_uplink_events LIMIT 1`);

    const onlineMs = automation.loraOnlineThresholdMs;

    // Gateways desde ChirpStack: solo para admin (no exponer a residentes/viewers)
    let gateways = [];
    let gatewaySummary = { online: 0, total: 0, chirpstackConnected: false, chirpstackConfigured: false };
    if (req.user?.role === 'admin') {
      const cs = await fetchChirpStackInventory();
      gateways = cs.gateways || [];
      gatewaySummary = {
        online: gateways.filter((g) => g.online).length,
        total: gateways.length,
        chirpstackConnected: cs.connected,
        chirpstackConfigured: cs.configured,
        error: cs.error || null,
      };
    }

    return res.json({
      gateways,
      gatewaySummary,
      uplinks24hTotal: uplinks24hResult.rows[0]?.total ?? 0,
      loraSensors: withDeveui.rows.map((r) => {
        const lastValue =
          r.last_meter_reading != null ? Number(r.last_meter_reading)
          : r.last_value != null ? Number(r.last_value)
          : null;
        return {
          ...r,
          last_value: lastValue,
          online: resolveSensorOnline(r, onlineMs),
        };
      }),
      sensorsWithoutLora: withoutDeveui.rows,
      recentUplinks: recent.rows,
      hasLora: withDeveui.rows.length > 0 || anyEvent.rows.length > 0,
      automation: {
        pollIntervalMinutes: Math.round(automation.dashboardPollMs / 60000),
        uplinkIntervalMinutes: Math.round(automation.sensorUplinkIntervalMs / 60000),
        onlineThresholdMinutes: Math.round(onlineMs / 60000),
        mqtt: getMqttBridgeStatus(),
      },
    });
  } catch (error) {
    if (error.code === '42P01') {
      return res.json({
        loraSensors: [],
        sensorsWithoutLora: [],
        recentUplinks: [],
        hasLora: false,
        notice: 'Tablas LoRA no creadas; ejecuta migraciones del servidor (027).'
      });
    }
    return next(error);
  }
};

module.exports = { getLoraHealth, getLoraInventory };
