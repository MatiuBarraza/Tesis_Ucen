/**
 * Ingesta HTTP desde ChirpStack (Application → integración HTTP)
 * @see https://www.chirpstack.io/docs/chirpstack/integrations/http.html
 */
const { AppError } = require('../middleware/errorHandler.middleware');
const { processChirpStackUplink } = require('../services/chirpstack-uplink.service');

/**
 * POST /api/integrations/chirpstack/uplink
 * Query: ?event=up (otros eventos → 204 sin procesar)
 * Header: X-API-Key: <CHIRPSTACK_INTEGRATION_API_KEY>
 */
const postUplink = async (req, res, next) => {
  try {
    const key = req.get('x-api-key') || req.get('authorization')?.replace(/^Bearer\s+/i, '');
    const expected = process.env.CHIRPSTACK_INTEGRATION_API_KEY;
    if (!expected) {
      return next(
        new AppError(
          'Integración ChirpStack deshabilitada: define CHIRPSTACK_INTEGRATION_API_KEY en el servidor',
          503
        )
      );
    }
    if (key !== expected) {
      return next(new AppError('API key inválida', 401));
    }

    const contentType = (req.get('content-type') || '').toLowerCase();
    if (
      contentType.includes('protobuf') ||
      (contentType.includes('octet-stream') && !contentType.includes('json'))
    ) {
      return res.status(415).json({
        ok: false,
        error: 'unsupported_content_type',
        message:
          'Cuerpo Protobuf no soportado. En ChirpStack use el marshaler JSON para la integración HTTP.',
      });
    }

    const eventParam = (req.query.event || '').toLowerCase();
    if (eventParam && eventParam !== 'up') {
      return res.status(204).end();
    }

    const result = await processChirpStackUplink(req.body || {});
    return res.status(result.statusCode).json(result.body);
  } catch (error) {
    if (error.code === '42P01' || error.code === '42703') {
      return next(
        new AppError(
          'Base de datos sin columnas o tablas necesarias; ejecute migraciones (028, 029) y reinicie el servidor',
          503
        )
      );
    }
    return next(error);
  }
};

module.exports = { postUplink };
