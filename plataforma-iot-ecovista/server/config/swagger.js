const openapiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'EcoVista API',
    version: '1.2.0',
    description: 'Plataforma IoT de monitoreo de electricidad y agua — REST + WebSocket',
  },
  servers: [{ url: '/api/v1', description: 'API v1' }, { url: '/api', description: 'Legacy alias' }],
  paths: {
    '/health': { get: { summary: 'Health check', tags: ['System'] } },
    '/auth/login': { post: { summary: 'Login JWT', tags: ['Auth'] } },
    '/sensors/dashboard': { get: { summary: 'Dashboard metrics', tags: ['Sensors'], security: [{ bearerAuth: [] }] } },
    '/analytics/forecast': { get: { summary: 'Consumption forecast', tags: ['Analytics'], security: [{ bearerAuth: [] }] } },
    '/analytics/anomalies': { get: { summary: 'Anomaly detection', tags: ['Analytics'], security: [{ bearerAuth: [] }] } },
    '/reports/pdf': { get: { summary: 'Export PDF report', tags: ['Reports'], security: [{ bearerAuth: [] }] } },
    '/reports/excel': { get: { summary: 'Export Excel report', tags: ['Reports'], security: [{ bearerAuth: [] }] } },
    '/integrations/chirpstack/uplink': { post: { summary: 'ChirpStack HTTP uplink', tags: ['IoT'] } },
  },
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      apiKey: { type: 'apiKey', in: 'header', name: 'X-API-Key' },
    },
  },
};

function mountSwagger(app) {
  const swaggerUi = require('swagger-ui-express');
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openapiSpec));
  app.get('/api/openapi.json', (req, res) => res.json(openapiSpec));
}

module.exports = { mountSwagger, openapiSpec };
