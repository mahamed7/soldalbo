const ApiError = require('../utils/ApiError');

/**
 * Use after authenticate + requireRole('admin'). Sets req.restaurantId.
 * Tenant rule: every admin query MUST include { restaurant: req.restaurantId }.
 * Another restaurant's document is reported as 404, never 403.
 */
module.exports = (req, _res, next) => {
  if (!req.user || !req.user.restaurant) return next(ApiError.forbidden());
  req.restaurantId = req.user.restaurant;
  next();
};
