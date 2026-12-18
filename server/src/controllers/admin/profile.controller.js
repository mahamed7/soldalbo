const asyncHandler = require('../../utils/asyncHandler');
const { ok } = require('../../utils/respond');
const serialize = require('../../utils/serialize');
const profile = require('../../services/admin/profile.service');

exports.get = asyncHandler(async (req, res) => {
  const { user, restaurant } = await profile.getProfile(req.user);
  ok(res, { user: serialize.user(user), restaurant: serialize.restaurantSummary(restaurant) });
});

exports.update = asyncHandler(async (req, res) => {
  const user = await profile.updateProfile(req.user, req.body);
  ok(res, { user: serialize.user(user) });
});

exports.changePassword = asyncHandler(async (req, res) => {
  // New tokens for this device; every other device is signed out.
  ok(res, await profile.changePassword(req.user, req.body, req.get('user-agent')));
});
