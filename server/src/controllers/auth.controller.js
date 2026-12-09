const asyncHandler = require('../utils/asyncHandler');
const { ok, created } = require('../utils/respond');
const serialize = require('../utils/serialize');
const { ROLES } = require('../constants');
const auth = require('../services/auth.service');
const tokens = require('../services/token.service');

const ua = (req) => req.get('user-agent');

exports.register = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await auth.register(req.body, ua(req));
  created(res, { user: serialize.user(user), accessToken, refreshToken });
});

exports.login = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await auth.login(req.body, ROLES.CUSTOMER, ua(req));
  ok(res, { user: serialize.user(user), accessToken, refreshToken });
});

exports.adminLogin = asyncHandler(async (req, res) => {
  const result = await auth.login(req.body, ROLES.ADMIN, ua(req));
  ok(res, {
    user: serialize.user(result.user),
    restaurant: serialize.restaurantSummary(result.restaurant),
    accessToken: result.accessToken,
    refreshToken: result.refreshToken,
  });
});

exports.refresh = asyncHandler(async (req, res) => {
  ok(res, await tokens.rotate(req.body.refreshToken, ua(req)));
});

exports.logout = asyncHandler(async (req, res) => {
  await auth.logout(req.user, req.body.refreshToken);
  ok(res, {});
});

exports.forgotPassword = asyncHandler(async (req, res) => {
  await auth.forgotPassword(req.body);
  ok(res, {});
});

exports.resetPassword = asyncHandler(async (req, res) => {
  await auth.resetPassword(req.body);
  ok(res, {});
});

exports.me = asyncHandler(async (req, res) => {
  const { user, restaurant } = await auth.me(req.user);
  const data = { user: serialize.user(user) };
  if (restaurant) data.restaurant = serialize.restaurantSummary(restaurant);
  ok(res, data);
});
