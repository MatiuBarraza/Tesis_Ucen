/**
 * Feature flags for gradual rollout
 */
module.exports = {
  realtime: process.env.FEATURE_REALTIME !== 'false',
  timescaledb: process.env.FEATURE_TIMESCALEDB === 'true',
  redisCache: process.env.FEATURE_REDIS_CACHE === 'true',
  totp2fa: process.env.FEATURE_TOTP_2FA !== 'false',
  forecast: process.env.FEATURE_FORECAST !== 'false',
  anomalyDetection: process.env.FEATURE_ANOMALY !== 'false',
  scheduledReports: process.env.FEATURE_SCHEDULED_REPORTS !== 'false',
  webhooks: process.env.FEATURE_WEBHOOKS !== 'false',
};
