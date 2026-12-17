const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const env = require('../config/env');

const MINUTES = 60 * 1000;

const handler = (_req, res) =>
  res.status(429).json({
    success: false,
    error: { code: 'RATE_LIMITED', message: 'Too many requests. Please try again later.' },
  });

const sha = (value) => crypto.createHash('sha256').update(value).digest('hex');
const ipOf = (req) => rateLimit.ipKeyGenerator?.(req.ip) ?? req.ip;

/**
 * Mobile carriers and shared Wi-Fi put many phones behind one IP address, so counting by IP alone
 * would let a few people lock everyone else out. Signed-in people are counted by account. Only a
 * token with a valid signature counts (an expired one is fine), so inventing tokens gains nothing.
 */
function accountOrIp(req) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme === 'Bearer' && token) {
    try {
      const { sub } = jwt.verify(token, env.JWT_ACCESS_SECRET, {
        algorithms: ['HS256'],
        ignoreExpiration: true,
      });
      return `user:${sub}`;
    } catch {
      // Not one of our tokens: count the address.
    }
  }
  return `ip:${ipOf(req)}`;
}

function identifierOf(req) {
  const id = typeof req.body?.identifier === 'string' ? req.body.identifier : '';
  return id.trim().toLowerCase();
}

function createRateLimits({ skip = () => env.isTest } = {}) {
  const make = (options) =>
    rateLimit({ standardHeaders: 'draft-7', legacyHeaders: false, handler, skip, ...options });

  return {
    // S-3: every request, 600 / 15 min per signed-in account, or per IP when signed out.
    globalLimiter: make({ windowMs: 15 * MINUTES, limit: 600, keyGenerator: accountOrIp }),

    // S-3: password guessing. 10 failed attempts / 15 min per account name and IP, and 100 failed
    // attempts / 15 min per IP over all names. Successful logins do not count.
    loginLimiter: [
      make({
        windowMs: 15 * MINUTES,
        limit: 100,
        skipSuccessfulRequests: true,
        keyGenerator: (req) => `login-ip:${ipOf(req)}`,
      }),
      make({
        windowMs: 15 * MINUTES,
        limit: 10,
        skipSuccessfulRequests: true,
        keyGenerator: (req) => `login:${ipOf(req)}:${sha(identifierOf(req))}`,
      }),
    ],

    // S-3: new accounts, 30 / 15 min per IP.
    registerLimiter: make({ windowMs: 15 * MINUTES, limit: 30 }),

    // S-3: session renewal, 30 / 15 min per session. Being blocked here must never be caused by
    // other people on the same network.
    refreshLimiter: make({
      windowMs: 15 * MINUTES,
      limit: 30,
      keyGenerator: (req) =>
        typeof req.body?.refreshToken === 'string'
          ? `refresh:${sha(req.body.refreshToken)}`
          : `refresh-ip:${ipOf(req)}`,
    }),

    // S-3: each wallet payment sends a prompt to a phone, 10 / 15 min per account.
    payLimiter: make({ windowMs: 15 * MINUTES, limit: 10, keyGenerator: accountOrIp }),

    // S-3: reset codes, 5 requests / hour per account name (falls back to IP).
    forgotPasswordLimiter: make({
      windowMs: 60 * MINUTES,
      limit: 5,
      keyGenerator: (req) => `fp:${identifierOf(req) || ipOf(req)}`,
    }),
  };
}

module.exports = { ...createRateLimits(), createRateLimits };
