/**
 * Cliente REST de ChirpStack v4 (chirpstack-rest-api proxy)
 */
const logger = require('../utils/logger');
const automation = require('../config/automation');

const PAGE_SIZE = 100;

const getConfig = () => ({
  apiUrl: (process.env.CHIRPSTACK_API_URL || '').replace(/\/$/, ''),
  apiToken: process.env.CHIRPSTACK_API_TOKEN || '',
  tenantId: process.env.CHIRPSTACK_TENANT_ID || null,
});

const isConfigured = () => {
  const { apiUrl, apiToken } = getConfig();
  return Boolean(apiUrl && apiToken);
};

const normalizeDevEui = (eui) => (eui || '').replace(/[^a-fA-F0-9]/g, '').toUpperCase();

const parseTimestamp = (value) => {
  if (!value) return null;
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && value.seconds != null) {
    return new Date(Number(value.seconds) * 1000).toISOString();
  }
  return null;
};

const isOnline = (lastSeenAt) => {
  if (!lastSeenAt) return false;
  const ts = new Date(lastSeenAt).getTime();
  if (Number.isNaN(ts)) return false;
  return Date.now() - ts < automation.loraOnlineThresholdMs;
};

const csFetch = async (path, query = {}) => {
  const { apiUrl, apiToken, tenantId } = getConfig();
  const params = new URLSearchParams();
  Object.entries(query).forEach(([k, v]) => {
    if (v != null && v !== '') params.set(k, String(v));
  });
  if (tenantId && !params.has('tenantId')) params.set('tenantId', tenantId);
  const qs = params.toString();
  const url = `${apiUrl}${path}${qs ? `?${qs}` : ''}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'Grpc-Metadata-Authorization': `Bearer ${apiToken}`,
      },
      signal: controller.signal,
    });

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`ChirpStack ${res.status}: ${body.slice(0, 200) || res.statusText}`);
    }

    return res.json();
  } finally {
    clearTimeout(timeout);
  }
};

const fetchAllPages = async (path, extraQuery = {}) => {
  const items = [];
  let offset = 0;
  let total = Infinity;

  while (offset < total) {
    const data = await csFetch(path, { limit: PAGE_SIZE, offset, ...extraQuery });
    const batch = data.result || data.items || [];
    total = Number(data.totalCount ?? data.total ?? batch.length);
    items.push(...batch);
    if (batch.length < PAGE_SIZE) break;
    offset += PAGE_SIZE;
  }

  return items;
};

const mapGateway = (gw) => {
  const gatewayId = gw.gatewayId || gw.gateway_id || gw.id || '';
  const lastSeenAt = parseTimestamp(gw.lastSeenAt || gw.last_seen_at);
  return {
    id: gatewayId,
    name: gw.name || gatewayId || 'Gateway',
    kind: 'gateway',
    online: isOnline(lastSeenAt),
    lastSeenAt,
    location: gw.description || null,
    description: gw.description || null,
    gatewayId,
  };
};

const mapDevice = (dev) => {
  const devEui = normalizeDevEui(dev.devEui || dev.dev_eui);
  const lastSeenAt = parseTimestamp(dev.lastSeenAt || dev.last_seen_at);
  return {
    id: devEui,
    devEui,
    name: dev.name || devEui || 'Dispositivo',
    kind: 'device',
    online: isOnline(lastSeenAt),
    lastSeenAt,
    location: dev.description || null,
    description: dev.description || null,
    applicationName: dev.applicationName || dev.application_name || null,
    deviceProfileName: dev.deviceProfileName || dev.device_profile_name || null,
  };
};

const fetchDevicesForTenant = async () => {
  const applications = await fetchAllPages('/api/applications');
  if (applications.length === 0) return [];

  const deviceBatches = await Promise.all(
    applications.map(async (app) => {
      const appId = app.id || app.applicationId;
      if (!appId) return [];
      const rows = await fetchAllPages('/api/devices', { applicationId: appId });
      return rows.map((dev) => ({
        ...dev,
        applicationName: app.name || null,
        applicationId: appId,
      }));
    })
  );

  return deviceBatches.flat();
};

const fetchChirpStackInventory = async () => {
  if (!isConfigured()) {
    return {
      configured: false,
      connected: false,
      error: 'CHIRPSTACK_API_URL o CHIRPSTACK_API_TOKEN no configurados en server/.env',
      gateways: [],
      devices: [],
    };
  }

  let gateways = [];
  let devices = [];
  let gatewayError = null;
  let deviceError = null;

  try {
    const gatewayRows = await fetchAllPages('/api/gateways');
    gateways = gatewayRows.map(mapGateway);
  } catch (err) {
    gatewayError = err.message;
    logger.warn('ChirpStack gateways API error', { message: err.message });
  }

  try {
    const deviceRows = await fetchDevicesForTenant();
    devices = deviceRows.map(mapDevice);
  } catch (err) {
    deviceError = err.message;
    logger.warn('ChirpStack devices API error', { message: err.message });
  }

  const connected = !gatewayError && !deviceError;
  const error = gatewayError && deviceError
    ? `Gateways: ${gatewayError}; Devices: ${deviceError}`
    : gatewayError || deviceError || null;

  return {
    configured: true,
    connected: connected || gateways.length > 0 || devices.length > 0,
    error,
    gateways,
    devices,
  };
};

module.exports = {
  isConfigured,
  fetchChirpStackInventory,
  normalizeDevEui,
  isOnline,
};
