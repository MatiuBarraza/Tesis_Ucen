/**
 * Asegura que el administrador tenga:
 * - permisos completos en el rol "admin" (misma política ampliada + módulos usados en la API)
 * - asignación explícita del rol admin (sin roles extra que saturen o confundan)
 * - cuenta desbloqueada e historial de intentos fallidos limpiado
 */
const bcrypt = require('bcryptjs');
const { query, pool } = require('../database');
const logger = require('../utils/logger');
const { ensureOperationalData } = require('./ensure-operational-data');

const DEFAULT_ADMIN_PASSWORD = 'admin123';

/** Permisos canónicos del rol admin (sincronizados con migración 007 + módulos iot/audit/reminders) */
const ADMIN_FULL_PERMISSIONS = {
  users: ['create', 'read', 'update', 'delete'],
  sensors: ['*'],
  reports: ['*'],
  alerts: ['*'],
  system: ['*'],
  dashboard: ['*'],
  profile: ['read', 'update'],
  edificios: ['*'],
  carbon_footprint: ['*'],
  goals: ['*'],
  savings: ['*'],
  water_alerts: ['*'],
  recommendations: ['*'],
  benchmark: ['*'],
  company: ['*'],
  notifications: ['*'],
  reports_export: ['*'],
  devices: ['*'],
  badges: ['*'],
  benchmark_neighbors: ['*'],
  recommendations_personalized: ['*'],
  alerts_personal: ['*'],
  consumption_history: ['*'],
  support: ['*'],
  iot_devices: ['*'],
  audit: ['*'],
  reminders: ['*'],
};

async function ensureAdminComplete() {
  const permsStr = JSON.stringify(ADMIN_FULL_PERMISSIONS);

  await query(
    `UPDATE roles
     SET permissions = $1::jsonb, updated_at = CURRENT_TIMESTAMP
     WHERE name = 'admin'`,
    [permsStr]
  );

  const adminUser = await query(
    'SELECT id FROM users WHERE username = $1',
    ['admin']
  );
  if (adminUser.rows.length === 0) {
    if (require.main === module) {
      console.log('ℹ️  Usuario admin aún no existe; el seed lo creará al reiniciar.');
    } else {
      logger.warn('ensureAdminComplete: usuario admin no existe aún');
    }
    return;
  }

  const adminRole = await query(
    'SELECT id FROM roles WHERE name = $1',
    ['admin']
  );
  if (adminRole.rows.length === 0) {
    if (require.main === module) {
      console.log('ℹ️  Rol admin no existe; ejecuta migraciones.');
    } else {
      logger.warn('ensureAdminComplete: rol admin no encontrado');
    }
    return;
  }

  const userId = adminUser.rows[0].id;
  const roleId = adminRole.rows[0].id;

  await query(
    `INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2)
     ON CONFLICT (user_id, role_id) DO NOTHING`,
    [userId, roleId]
  );

  await query(
    `DELETE FROM user_roles WHERE user_id = $1 AND role_id != $2`,
    [userId, roleId]
  );

  await query('DELETE FROM locked_accounts WHERE user_id = $1', [userId]);
  await query('DELETE FROM login_attempts WHERE user_id = $1', [userId]);

  const resetPassword =
    require.main === module || process.env.RESET_ADMIN_PASSWORD === 'true';
  if (resetPassword) {
    const hashed = await bcrypt.hash(DEFAULT_ADMIN_PASSWORD, 10);
    await query(
      `UPDATE users
       SET password = $1,
           email = 'admin@ecovista.com',
           display_name = 'Administrador',
           updated_at = CURRENT_TIMESTAMP
       WHERE username = 'admin'`,
      [hashed]
    );
  }

  let operationalResult = null;
  if (process.env.BOOTSTRAP_OPERATIONAL_DATA === 'true') {
    operationalResult = await ensureOperationalData();
  }

  if (require.main === module) {
    console.log(
      resetPassword
        ? `✅ Admin: permisos actualizados, contraseña restablecida a "${DEFAULT_ADMIN_PASSWORD}".`
        : '✅ Admin: permisos actualizados, solo rol admin, cuenta lista.'
    );
    if (operationalResult?.sensors?.some((s) => s.created)) {
      const created = operationalResult.sensors.filter((s) => s.created).map((s) => s.type);
      console.log(`✅ Medidores LoRa registrados desde .env (${created.join(', ')}).`);
    }
  } else {
    logger.info('✅ Admin: permisos, rol, desbloqueo e intentos verificados');
    if (operationalResult && !operationalResult.skipped) {
      logger.info('✅ Registro LoRa desde .env verificado', {
        sensors: operationalResult.sensors?.length || 0,
      });
    }
  }
}

if (require.main === module) {
  ensureAdminComplete()
    .then(() => {
      if (process.stdout.isTTY) {
        console.log('Hecho.');
      }
    })
    .catch((err) => {
      console.error('❌', err);
      process.exit(1);
    })
    .finally(() => pool.end());
}

module.exports = { ensureAdminComplete, ADMIN_FULL_PERMISSIONS };
