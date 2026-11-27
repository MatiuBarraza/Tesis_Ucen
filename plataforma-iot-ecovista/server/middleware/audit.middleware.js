/**
 * Middleware de auditoría - Registra acciones tras operaciones exitosas
 */
const auditService = require('../services/audit.service');

/**
 * Registra una acción de auditoría después de que res.json sea enviado
 * Uso: router.post('/users', auditMiddleware('create', 'users'), usersController.createUser);
 * Nota: Se debe llamar manualmente desde el controller o usar wrapper
 *
 * Alternativa: wrapper que devuelve función para registrar tras éxito
 */
const audit = (action, entity, getEntityId = (req, res) => req.params.id) => {
  return async (req, res, next) => {
    const originalJson = res.json.bind(res);
    res.json = function (body) {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        const entityId = typeof getEntityId === 'function' ? getEntityId(req, res) : getEntityId;
        auditService.log({
          userId: req.user?.id,
          action,
          entity,
          entityId: entityId ?? (body?.id ?? body?.user?.id ?? body?.edificio?.id),
          oldValues: req._auditOldValues,
          newValues: body?.user ?? body?.edificio ?? body,
          ipAddress: req.ip || req.connection?.remoteAddress,
          userAgent: req.get('user-agent')
        });
      }
      return originalJson(body);
    };
    next();
  };
};

module.exports = { audit };
