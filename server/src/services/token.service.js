const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const { RefreshToken, User } = require('../models');

const hashToken = (raw) => crypto.createHash('sha256').update(raw).digest('hex');

function signAccessToken(user) {
  const payload = { sub: user.id, role: user.role };
  if (user.restaurant) payload.restaurant = user.restaurant.toString();
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    algorithm: 'HS256',
    expiresIn: env.JWT_ACCESS_TTL,
  });
}

async function issueRefreshToken(userId, userAgent) {
  const raw = crypto.randomBytes(64).toString('hex');
  const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);
  await RefreshToken.create({
    user: userId,
    tokenHash: hashToken(raw),
    expiresAt,
    userAgent: userAgent ? String(userAgent).slice(0, 200) : undefined,
  });
  return raw;
}

async function issueTokenPair(user, userAgent) {
  return {
    accessToken: signAccessToken(user),
    refreshToken: await issueRefreshToken(user._id, userAgent),
  };
}

async function revokeAllForUser(userId, reason) {
  await RefreshToken.updateMany(
    { user: userId, revokedAt: null },
    { revokedAt: new Date(), ...(reason && { revokedReason: reason }) },
  );
}

/**
 * Rotation: the presented token is revoked and a new pair issued.
 * Presenting a token that was already revoked revokes all of that user's tokens (reuse detection).
 */
async function rotate(rawToken, userAgent) {
  const tokenHash = hashToken(rawToken);
  const now = new Date();

  // Atomic claim, so two concurrent refreshes cannot both succeed.
  const claimed = await RefreshToken.findOneAndUpdate(
    { tokenHash, revokedAt: null, expiresAt: { $gt: now } },
    { revokedAt: now },
    { new: true },
  );

  if (!claimed) {
    const existing = await RefreshToken.findOne({ tokenHash });
    if (existing && existing.revokedAt && existing.revokedReason !== 'password') {
      await revokeAllForUser(existing.user);
    }
    throw ApiError.unauthenticated('Session expired. Please log in again.');
  }

  const user = await User.findById(claimed.user);
  if (!user || !user.isActive) {
    throw ApiError.unauthenticated('Session expired. Please log in again.');
  }

  const pair = await issueTokenPair(user, userAgent);
  claimed.replacedByHash = hashToken(pair.refreshToken);
  await claimed.save();
  return pair;
}

async function revoke(rawToken, userId) {
  await RefreshToken.updateOne(
    { tokenHash: hashToken(rawToken), user: userId, revokedAt: null },
    { revokedAt: new Date() },
  );
}

module.exports = { hashToken, signAccessToken, issueTokenPair, rotate, revoke, revokeAllForUser };
