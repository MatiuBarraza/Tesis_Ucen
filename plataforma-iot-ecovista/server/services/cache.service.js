const features = require('../config/features');
const envConfig = require('../config/environment');
const logger = require('../utils/logger');

let redisClient = null;

async function getRedis() {
  if (!features.redisCache) return null;
  if (redisClient) return redisClient;
  try {
    const { createClient } = require('redis');
    redisClient = createClient({
      socket: {
        host: envConfig.redis?.host || 'localhost',
        port: envConfig.redis?.port || 6379,
      },
      password: envConfig.redis?.password || undefined,
    });
    redisClient.on('error', (err) => logger.warn('Redis error', { message: err.message }));
    await redisClient.connect();
    return redisClient;
  } catch (err) {
    logger.warn('Redis unavailable, cache disabled', { message: err.message });
    return null;
  }
}

async function cacheGet(key) {
  const client = await getRedis();
  if (!client) return null;
  const val = await client.get(key);
  return val ? JSON.parse(val) : null;
}

async function cacheSet(key, value, ttlSeconds = 300) {
  const client = await getRedis();
  if (!client) return false;
  await client.setEx(key, ttlSeconds, JSON.stringify(value));
  return true;
}

async function cacheDel(key) {
  const client = await getRedis();
  if (!client) return false;
  await client.del(key);
  return true;
}

module.exports = { getRedis, cacheGet, cacheSet, cacheDel };
