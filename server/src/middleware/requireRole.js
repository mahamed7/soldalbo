const ApiError = require('../utils/ApiError');

// Use after authenticate: requireRole('admin') or requireRole('customer').
module.exports =
  (...roles) =>
  (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) return next(ApiError.forbidden());
    next();
  };
