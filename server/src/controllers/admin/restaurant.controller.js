const asyncHandler = require('../../utils/asyncHandler');
const { ok } = require('../../utils/respond');
const serialize = require('../../utils/serialize');
const settings = require('../../services/admin/restaurant.service');

exports.get = asyncHandler(async (req, res) => {
  ok(res, serialize.restaurant(await settings.getRestaurant(req.restaurantId)));
});

exports.update = asyncHandler(async (req, res) => {
  ok(res, serialize.restaurant(await settings.updateProfile(req.restaurantId, req.body)));
});

exports.setAvailability = asyncHandler(async (req, res) => {
  const restaurant = await settings.setAvailability(req.restaurantId, req.body.isAcceptingOrders);
  ok(res, serialize.restaurant(restaurant));
});

exports.updateFulfillment = asyncHandler(async (req, res) => {
  ok(res, serialize.restaurant(await settings.updateFulfillment(req.restaurantId, req.body)));
});

exports.updatePaymentMethods = asyncHandler(async (req, res) => {
  ok(res, serialize.restaurant(await settings.updatePaymentMethods(req.restaurantId, req.body)));
});
