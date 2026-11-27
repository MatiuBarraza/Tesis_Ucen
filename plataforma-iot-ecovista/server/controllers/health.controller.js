/**
 * Health Controller
 */
const { query } = require('../database');
const { ensureAdminComplete } = require('../scripts/ensure-admin-complete');
const { ensureOperationalData } = require('../scripts/ensure-operational-data');

const getHealth = async (req, res) => {
  const health = {
    status: 'ok',
    message: 'Servidor EcoVista funcionando correctamente',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    uptime: process.uptime(),
    checks: {}
  };

  // Verificar base de datos
  try {
    await query('SELECT 1');
    health.checks.database = 'ok';
  } catch (error) {
    health.checks.database = 'error';
    health.status = 'degraded';
  }

  const statusCode = health.status === 'ok' ? 200 : 503;
  res.status(statusCode).json(health);
};

/** Solo desarrollo: restablece admin123 y fixtures demo para E2E. */
const resetAdminForE2E = async (req, res, next) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).json({ success: false, message: 'Not found' });
  }
  try {
    process.env.RESET_ADMIN_PASSWORD = 'true';
    await ensureAdminComplete();
    if (process.env.BOOTSTRAP_OPERATIONAL_DATA === 'true') {
      await ensureOperationalData();
    }
    res.json({ success: true, message: 'Admin restablecido (sin datos simulados)' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getHealth,
  resetAdminForE2E,
};
