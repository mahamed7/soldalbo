const rateLimit = require('express-rate-limit');
const env = require('../config/env');

const handler = (_req, res) =>
  res.status(429).json({
    success: false,
    error: { code: 'RATE_LIMITED', message: 'Too many requests. Please try again later.' },
  });

const common = {
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler,
  skip: () => env.isTest,
};

// S-3: global 300 / 15 min / IP.
const globalLimiter = rateLimit({ ...common, windowMs: 15 * 60 * 1000, limit: 300 });

// S-3: /auth/* 10 / 15 min / IP.
const authLimiter = rateLimit({ ...common, windowMs: 15 * 60 * 1000, limit: 10 });

// S-3: forgot-password 5 / hour / identifier (falls back to IP).
const forgotPasswordLimiter = rateLimit({
  ...common,
  windowMs: 60 * 60 * 1000,
  limit: 5,
  keyGenerator: (req) => {
    const id = typeof req.body?.identifier === 'string' ? req.body.identifier : '';
    return `fp:${id.trim().toLowerCase() || req.ip}`;
  },
});

module.exports = { globalLimiter, authLimiter, forgotPasswordLimiter };
