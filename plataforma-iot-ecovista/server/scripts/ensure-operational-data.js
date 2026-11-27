/**
 * Preparación mínima de sitio — SIN datos simulados.
 * Solo asegura fila de company_settings y registra medidores LoRa si DEV_EUI_* está en .env.
 * Las lecturas entran únicamente por ChirpStack (HTTP/MQTT uplink).
 *
 * Desactivado por defecto: BOOTSTRAP_OPERATIONAL_DATA=false
 */
const { query, pool } = require('../database');
const logger = require('../utils/logger');

const normalizeDevEui = (eui) => (eui || '').replace(/[^a-fA-F0-9]/g, '').toUpperCase();

function sensorProfilesFromEnv() {
  const appId = (
    process.env.CHIRPSTACK_APPLICATION_ID ||
    process.env.APPLICATION_ID ||
    ''
  ).trim();
  const profiles = [];

  const waterEui = normalizeDevEui(process.env.DEV_EUI_WATER || process.env.DEV_EUI);
  if (waterEui) {
    profiles.push({
      type: 'water_gray',
      devEui: waterEui,
      name: process.env.SENSOR_NAME_WATER || 'Medidor de agua LoRa',
      unit: 'L',
      location: process.env.SENSOR_LOCATION_WATER || 'ChirpStack',
      objectKey: process.env.SENSOR_OBJECT_KEY_WATER || 'water_liters',
      appId,
    });
  }

  const elecEui = normalizeDevEui(process.env.DEV_EUI_ELECTRICITY);
  if (elecEui) {
    profiles.push({
      type: 'electricity',
      devEui: elecEui,
      name: process.env.SENSOR_NAME_ELECTRICITY || 'Medidor de electricidad LoRa',
      unit: 'kWh',
      location: process.env.SENSOR_LOCATION_ELECTRICITY || 'ChirpStack',
      objectKey: process.env.SENSOR_OBJECT_KEY_ELECTRICITY || 'electricity_kwh',
      appId,
    });
  }

  return profiles;
}

async function ensureCompanySettingsRow() {
  await query(`
    INSERT INTO company_settings (id, empresa, direccion, telefonos, identificacion, zona_horaria, imagen_login, validar_cedula)
    SELECT 1, '', '', '', '', 'America/Santiago', 'login-bg-6.jpg', true
    WHERE NOT EXISTS (SELECT 1 FROM company_settings WHERE id = 1)
  `);
  return { ensured: true };
}

/** Registra o actualiza sensor por dev_eui real — sin lecturas ni telemetría ficticia. */
async function registerLoraSensor(profile) {
  const existing = await query(
    `SELECT id FROM sensors
     WHERE UPPER(TRIM(dev_eui)) = $1 AND type = $2 AND is_active = true
     LIMIT 1`,
    [profile.devEui, profile.type]
  );
  if (existing.rows.length > 0) {
    return { id: existing.rows[0].id, created: false };
  }

  const inserted = await query(
    `INSERT INTO sensors (
       name, type, unit, location, is_active, dev_eui,
       chirpstack_application_id, chirpstack_object_value_key
     ) VALUES ($1, $2, $3, $4, true, $5, NULLIF($6, ''), $7)
     RETURNING id`,
    [
      profile.name,
      profile.type,
      profile.unit,
      profile.location,
      profile.devEui,
      profile.appId,
      profile.objectKey,
    ]
  );
  return { id: inserted.rows[0].id, created: true };
}

async function ensureOperationalData() {
  if (process.env.BOOTSTRAP_OPERATIONAL_DATA !== 'true') {
    return { skipped: true, reason: 'BOOTSTRAP_OPERATIONAL_DATA is not true (solo datos reales vía ChirpStack)' };
  }

  const result = {
    company: null,
    sensors: [],
    note: 'Sin lecturas simuladas — configure ChirpStack y DEV_EUI_* en .env',
  };

  try {
    result.company = await ensureCompanySettingsRow();

    const profiles = sensorProfilesFromEnv();
    if (profiles.length === 0) {
      result.sensorsSkipped = 'Defina DEV_EUI_WATER y/o DEV_EUI_ELECTRICITY en server/.env';
      return result;
    }

    for (const profile of profiles) {
      const sensor = await registerLoraSensor(profile);
      result.sensors.push({ type: profile.type, devEui: profile.devEui, ...sensor });
    }

    return result;
  } catch (err) {
    if (err.code === '42P01') {
      logger.warn('ensureOperationalData: tablas no disponibles aún');
      return { skipped: true, reason: 'schema_not_ready' };
    }
    throw err;
  }
}

if (require.main === module) {
  ensureOperationalData()
    .then((result) => {
      console.log('✅ Sitio listo (sin datos simulados):', JSON.stringify(result, null, 2));
    })
    .catch((err) => {
      console.error('❌', err);
      process.exit(1);
    })
    .finally(() => pool.end());
}

module.exports = { ensureOperationalData, registerLoraSensor, sensorProfilesFromEnv };
