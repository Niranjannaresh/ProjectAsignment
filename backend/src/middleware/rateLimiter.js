const rateLimit = require('express-rate-limit');

const createRateLimiter = (windowMs, max, message) => {
  return rateLimit({
    windowMs,
    max,
    message: {
      message: message || `Too many requests. Please try again later.`,
    },
    standardHeaders: true,
    legacyHeaders: false,
  });
};

const authLimiter = createRateLimiter(
  15 * 60 * 1000, // 15 minutes
  5,
  'Too many authentication attempts. Please try again after 15 minutes.'
);

const testCaseLimiter = createRateLimiter(
  60 * 60 * 1000, // 1 hour
  100,
  'Too many test case requests. Limit: 100 per hour.'
);

const executionLimiter = createRateLimiter(
  60 * 60 * 1000, // 1 hour
  200,
  'Too many execution requests. Limit: 200 per hour.'
);

const analyticsLimiter = createRateLimiter(
  60 * 60 * 1000, // 1 hour
  50,
  'Too many analytics requests. Limit: 50 per hour.'
);

module.exports = {
  authLimiter,
  testCaseLimiter,
  executionLimiter,
  analyticsLimiter,
};
