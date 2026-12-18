const jwt = require('jsonwebtoken');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { User } = require('../models');

// Verifies the Bearer access token, loads the active user and sets req.user.
module.exports = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) throw ApiError.unauthenticated();

  let payload;
  try {
    payload = jwt.verify(token, env.JWT_ACCESS_SECRET, { algorithms: ['HS256'] });
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new ApiError(401, 'TOKEN_EXPIRED', 'Session expired');
    }
    throw ApiError.unauthenticated();
  }

  const user = await User.findById(payload.sub);
  if (!user || !user.isActive || user.role !== payload.role) throw ApiError.unauthenticated();
  // Signed in before the password changed: that device must log in again.
  if (user.passwordChangedAt && payload.iat < Math.floor(user.passwordChangedAt.getTime() / 1000)) {
    throw ApiError.unauthenticated('Session expired. Please log in again.');
  }

  req.user = user;
  next();
});
