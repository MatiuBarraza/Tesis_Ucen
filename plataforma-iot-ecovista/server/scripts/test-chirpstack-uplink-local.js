/**
 * POST de prueba al endpoint ChirpStack (requiere API en marcha y CHIRPSTACK_INTEGRATION_API_KEY).
 * Uso: node scripts/test-chirpstack-uplink-local.js
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), override: true });

const http = require('http');

const key = process.env.CHIRPSTACK_INTEGRATION_API_KEY;
const port = Number(process.env.PORT) || 5000;
const devEui = (process.env.DEV_EUI || 'a8404177795dd778').replace(/[^a-fA-F0-9]/g, '');
const applicationId = process.env.APPLICATION_ID || 'b57ef28d-2760-43ac-98ca-fb6489e26181';

if (!key) {
  console.error('Falta CHIRPSTACK_INTEGRATION_API_KEY en server/.env');
  process.exit(1);
}

const body = JSON.stringify({
  deduplicationId: `ecovista-test-${Date.now()}`,
  time: new Date().toISOString(),
  deviceInfo: {
    devEui,
    applicationId,
  },
  fPort: Number(process.env.FPORT) || 2,
  fCnt: 42,
  object: {
    water_m3: 479.88,
    water_liters: 479880,
    water_display: '479.88 m³',
    battery_v: 3.6,
    camera_detected: true,
  },
});

const req = http.request(
  {
    hostname: '127.0.0.1',
    port,
    path: '/api/integrations/chirpstack/uplink?event=up',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(body),
      'X-API-Key': key,
    },
  },
  (res) => {
    let data = '';
    res.on('data', (c) => {
      data += c;
    });
    res.on('end', () => {
      console.log('Status:', res.statusCode);
      console.log('Body:', data);
      if (res.statusCode !== 201 && res.statusCode !== 200) {
        process.exit(1);
      }
    });
  }
);

req.on('error', (e) => {
  console.error('Error de conexión (¿está el servidor en', port, '?):', e.message);
  process.exit(1);
});

req.write(body);
req.end();
