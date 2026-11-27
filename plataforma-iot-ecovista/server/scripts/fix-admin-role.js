/**
 * Compatibilidad: delega en ensure-admin-complete (permisos, rol exclusivo, desbloqueo).
 */
const { ensureAdminComplete } = require('./ensure-admin-complete');
const { pool } = require('../database');

async function fixAdminRole() {
  return ensureAdminComplete();
}

if (require.main === module) {
  fixAdminRole()
    .then(() => {
      console.log('✅ Proceso completado');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Error:', error);
      process.exit(1);
    })
    .finally(() => pool.end());
}

module.exports = { fixAdminRole };
