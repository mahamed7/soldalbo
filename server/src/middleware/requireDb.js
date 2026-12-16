const ApiError = require('../utils/ApiError');
const { dbIsUp } = require('../config/db');

// Without this, requests wait for the database until the app gives up. Answer at once instead.
module.exports = (_req, _res, next) => next(dbIsUp() ? undefined : ApiError.unavailable());
