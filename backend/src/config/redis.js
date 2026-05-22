const Redis = require('ioredis');

let redis = null;

if (process.env.REDIS_URL) {
  redis = new Redis(process.env.REDIS_URL, {
    maxRetriesPerRequest: 3,
    retryStrategy(times) {
      if (times > 3) {
        console.warn('Redis connection failed after 3 retries. Running without cache.');
        return null;
      }
      return Math.min(times * 200, 2000);
    },
    lazyConnect: true,
  });

  redis.on('error', (err) => {
    console.warn('Redis Client Error:', err.message);
    redis = null;
  });
} else {
  console.warn('REDIS_URL not set. Running without caching.');
}

const CACHE_TTL = {
  ANALYTICS: 900,      // 15 minutes
  TEST_SUITE: 1800,    // 30 minutes
  PROJECT_META: 3600,  // 1 hour
  DEFAULT: 300,        // 5 minutes
};

const getCache = async (key) => {
  if (!redis) return null;
  try {
    const data = await redis.get(key);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
};

const setCache = async (key, data, ttl = CACHE_TTL.DEFAULT) => {
  if (!redis) return;
  try {
    await redis.setex(key, ttl, JSON.stringify(data));
  } catch {
    // silently fail
  }
};

const invalidateCache = async (pattern) => {
  if (!redis) return;
  try {
    const keys = await redis.keys(pattern);
    if (keys.length > 0) {
      await redis.del(keys);
    }
  } catch {
    // silently fail
  }
};

const invalidateProjectCache = async (projectId) => {
  await invalidateCache(`analytics:project:${projectId}`);
  await invalidateCache(`suites:project:${projectId}`);
  await invalidateCache(`project:${projectId}`);
};

module.exports = {
  redis,
  getCache,
  setCache,
  invalidateCache,
  invalidateProjectCache,
  CACHE_TTL,
};
