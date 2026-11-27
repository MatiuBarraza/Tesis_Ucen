/**
 * Servicio de auditoría - Registro de acciones
 */
const { query } = require('../database');
const logger = require('../utils/logger');

/**
 * Registra un evento de auditoría
 * @param {Object} params
 * @param {number} [params.userId] - ID del usuario (null para operaciones sin usuario)
 * @param {string} params.action - create|update|delete|login|logout
 * @param {string} params.entity - users|edificios|tickets|company_settings|...
 * @param {string|number} [params.entityId] - ID de la entidad afectada
 * @param {Object} [params.oldValues] - Valores anteriores (para update/delete)
 * @param {Object} [params.newValues] - Valores nuevos (para create/update)
 * @param {string} [params.ipAddress] - IP del cliente
 * @param {string} [params.userAgent] - User-Agent del cliente
 */
const log = async ({
  userId = null,
  action,
  entity,
  entityId = null,
  oldValues = null,
  newValues = null,
  ipAddress = null,
  userAgent = null
}) => {
  try {
    await query(
      `INSERT INTO audit_log (user_id, action, entity, entity_id, old_values, new_values, ip_address, user_agent)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        userId,
        action,
        entity,
        entityId ? String(entityId) : null,
        oldValues ? JSON.stringify(oldValues) : null,
        newValues ? JSON.stringify(newValues) : null,
        ipAddress,
        userAgent
      ]
    );
  } catch (error) {
    logger.error('Error al registrar auditoría:', { error: error.message });
    // No lanzar error para no afectar el flujo principal
  }
};

module.exports = { log };
