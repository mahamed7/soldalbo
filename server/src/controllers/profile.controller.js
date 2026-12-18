const asyncHandler = require('../utils/asyncHandler');
const { ok, created } = require('../utils/respond');
const serialize = require('../utils/serialize');
const profile = require('../services/profile.service');
const auth = require('../services/auth.service');

// req.user is set by authenticate + requireRole('customer') at the /me mount.

exports.updateProfile = asyncHandler(async (req, res) => {
  const user = await profile.updateProfile(req.user._id, req.body);
  ok(res, { user: serialize.user(user) });
});

exports.changePassword = asyncHandler(async (req, res) => {
  await auth.changePassword(req.user._id, req.body);
  ok(res, {});
});

exports.listAddresses = asyncHandler(async (req, res) => {
  // authenticate has just loaded this customer, addresses included.
  ok(res, req.user.addresses.map(serialize.address));
});

exports.createAddress = asyncHandler(async (req, res) => {
  const address = await profile.createAddress(req.user._id, req.body);
  created(res, serialize.address(address));
});

exports.updateAddress = asyncHandler(async (req, res) => {
  const address = await profile.updateAddress(req.user._id, req.params.addressId, req.body);
  ok(res, serialize.address(address));
});

exports.deleteAddress = asyncHandler(async (req, res) => {
  await profile.deleteAddress(req.user._id, req.params.addressId);
  ok(res, {});
});
