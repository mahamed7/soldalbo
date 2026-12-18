const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const { normalizePhone, looksLikeEmail } = require('../utils/phone');
const { ROLES } = require('../constants');
const { User, Restaurant, PasswordReset } = require('../models');
const tokens = require('./token.service');
const { getNotifier } = require('./notify/Notifier');

// 10 is the OWASP minimum for bcrypt and takes about 0.17 s here (12 took 0.63 s on every login).
// Older, stronger hashes still work and are rewritten at the next login.
const BCRYPT_COST = env.isTest ? 4 : 10;
const RESET_CODE_MINUTES = 10;
const RESET_MAX_ATTEMPTS = 5;

// Compared against when no user matches, so a missing account takes as long as a wrong password.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password-0', BCRYPT_COST);

const hashPassword = (plain) => bcrypt.hash(plain, BCRYPT_COST);

function identifierQuery(identifier) {
  if (looksLikeEmail(identifier)) return { email: identifier.trim().toLowerCase() };
  const phone = normalizePhone(identifier);
  return phone ? { phone } : null;
}

async function findByIdentifier(identifier, withPassword = false) {
  const query = identifierQuery(identifier);
  if (!query) return null;
  const q = User.findOne(query);
  return withPassword ? q.select('+passwordHash') : q;
}

async function register({ name, phone, email, password }, userAgent) {
  const taken = await User.findOne({ $or: [{ phone }, ...(email ? [{ email }] : [])] }).lean();
  if (taken) {
    const details = [];
    if (taken.phone === phone)
      details.push({ path: 'phone', message: 'Phone is already registered' });
    if (email && taken.email === email)
      details.push({ path: 'email', message: 'Email is already registered' });
    throw ApiError.conflict('An account with these details already exists', details);
  }
  const user = await User.create({
    name,
    phone,
    email,
    passwordHash: await hashPassword(password),
    role: ROLES.CUSTOMER,
    lastLoginAt: new Date(),
  });
  const pair = await tokens.issueTokenPair(user, userAgent);
  return { user, ...pair };
}

/** portal: 'customer' for /auth/login, 'admin' for /auth/admin/login. Wrong portal = invalid credentials. */
async function login({ identifier, password }, portal, userAgent) {
  const user = await findByIdentifier(identifier, true);
  // Fetched while the password is being checked; only used once it matches.
  const restaurantLookup =
    portal === ROLES.ADMIN && user?.restaurant ? Restaurant.findById(user.restaurant).exec() : null;
  restaurantLookup?.catch(() => {});
  const hash = user ? user.passwordHash : DUMMY_HASH;
  const matches = await bcrypt.compare(password, hash);
  if (!user || !matches || !user.isActive || user.role !== portal) {
    throw ApiError.invalidCredentials();
  }

  let restaurant;
  if (portal === ROLES.ADMIN) {
    restaurant = await restaurantLookup;
    if (!restaurant) throw ApiError.invalidCredentials();
  }

  user.lastLoginAt = new Date();
  if (bcrypt.getRounds(user.passwordHash) !== BCRYPT_COST) {
    user.passwordHash = await hashPassword(password);
  }
  const [pair] = await Promise.all([tokens.issueTokenPair(user, userAgent), user.save()]);
  return { user, restaurant, ...pair };
}

async function me(user) {
  if (user.role !== ROLES.ADMIN) return { user };
  const restaurant = await Restaurant.findById(user.restaurant);
  return { user, restaurant };
}

async function logout(user, refreshToken) {
  await tokens.revoke(refreshToken, user._id);
}

const hashCode = (userId, code) =>
  crypto.createHmac('sha256', env.JWT_ACCESS_SECRET).update(`${userId}:${code}`).digest('hex');

/** Always resolves the same way, whether or not the account exists (S-9). */
async function forgotPassword({ identifier }) {
  const notifier = getNotifier();
  const deliveryMode = notifier.deliveryMode || 'sent';
  const user = await findByIdentifier(identifier);
  if (!user || !user.isActive || deliveryMode === 'unavailable') return { deliveryMode };

  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
  await PasswordReset.updateMany({ user: user._id, usedAt: null }, { usedAt: new Date() });
  await PasswordReset.create({
    user: user._id,
    codeHash: hashCode(user.id, code),
    expiresAt: new Date(Date.now() + RESET_CODE_MINUTES * 60 * 1000),
  });

  await notifier.send({
    to: { phone: user.phone, email: user.email },
    template: 'password_reset_code',
    data: { name: user.name, code, minutes: RESET_CODE_MINUTES },
  });
  return { deliveryMode };
}

async function resetPassword({ identifier, code, newPassword }) {
  const invalid = () =>
    ApiError.badRequest('The code is wrong or has expired', [
      { path: 'code', message: 'The code is wrong or has expired' },
    ]);

  const user = await findByIdentifier(identifier);
  if (!user || !user.isActive) throw invalid();

  const reset = await PasswordReset.findOne({
    user: user._id,
    usedAt: null,
    expiresAt: { $gt: new Date() },
  }).sort({ createdAt: -1 });
  if (!reset || reset.attempts >= RESET_MAX_ATTEMPTS) throw invalid();

  const expected = Buffer.from(reset.codeHash, 'hex');
  const actual = Buffer.from(hashCode(user.id, code), 'hex');
  if (!crypto.timingSafeEqual(expected, actual)) {
    reset.attempts += 1;
    if (reset.attempts >= RESET_MAX_ATTEMPTS) reset.usedAt = new Date();
    await reset.save();
    throw invalid();
  }

  reset.usedAt = new Date();
  await reset.save();
  await User.updateOne(
    { _id: user._id },
    { passwordHash: await hashPassword(newPassword), passwordChangedAt: new Date() },
  );
  await tokens.revokeAllForUser(user._id, 'password');
}

/**
 * Used by PATCH /me/password and PATCH /admin/profile/password. Every other device is signed out;
 * this one gets new tokens, so it stays logged in. Returns { accessToken, refreshToken }.
 */
async function changePassword(userId, { currentPassword, newPassword }, userAgent) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) throw ApiError.notFound();
  const matches = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!matches) {
    throw ApiError.badRequest('Current password is wrong', [
      { path: 'currentPassword', message: 'Current password is wrong' },
    ]);
  }
  user.passwordHash = await hashPassword(newPassword);
  user.passwordChangedAt = new Date();
  await user.save();
  await tokens.revokeAllForUser(user._id, 'password');
  return tokens.issueTokenPair(user, userAgent);
}

module.exports = {
  hashPassword,
  register,
  login,
  me,
  logout,
  forgotPassword,
  resetPassword,
  changePassword,
  RESET_CODE_MINUTES,
};
