const { ZodError } = require('zod');
const mongoose = require('mongoose');
const multer = require('multer');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');

function toApiError(err) {
  if (err instanceof ApiError) return err;

  if (err instanceof ZodError) {
    const details = err.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
    const first = details[0];
    const message = first ? `${first.path || 'request'}: ${first.message}` : 'Invalid request';
    return new ApiError(400, 'VALIDATION_ERROR', message, details);
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((e) => ({ path: e.path, message: e.message }));
    return new ApiError(400, 'VALIDATION_ERROR', 'Invalid data', details);
  }

  if (err instanceof mongoose.Error.CastError) return ApiError.notFound();

  if (err && err.code === 11000) {
    const fields = Object.keys(err.keyPattern || err.keyValue || {});
    return ApiError.conflict(
      'Already exists',
      fields.map((f) => ({ path: f, message: 'Already in use' })),
    );
  }

  // The database went away while the request was running.
  if (
    err instanceof mongoose.Error.MongooseServerSelectionError ||
    [
      'MongoServerSelectionError',
      'MongoNetworkError',
      'MongoNetworkTimeoutError',
      'MongoNotConnectedError',
    ].includes(err?.name)
  ) {
    return ApiError.unavailable();
  }

  if (err instanceof multer.MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'Image must be 3 MB or smaller' : err.message;
    return new ApiError(400, 'VALIDATION_ERROR', message);
  }

  if (err && err.type === 'entity.parse.failed') {
    return new ApiError(400, 'VALIDATION_ERROR', 'Request body is not valid JSON');
  }
  if (err && err.type === 'entity.too.large') {
    return new ApiError(413, 'VALIDATION_ERROR', 'Request body is too large');
  }

  return null;
}

// eslint-disable-next-line no-unused-vars
module.exports = (err, req, res, _next) => {
  let apiError = toApiError(err);
  if (!apiError) {
    // S-10: log the error server-side, never send internals to the client.
    if (!env.isTest) console.error(`[${req.id || '-'}]`, err);
    apiError = new ApiError(500, 'INTERNAL_ERROR', 'Something went wrong. Please try again.');
  }

  const body = { success: false, error: { code: apiError.code, message: apiError.message } };
  if (apiError.details !== undefined) body.error.details = apiError.details;
  if (!env.isProd && apiError.status === 500 && err && err.message) body.error.debug = err.message;
  res.status(apiError.status).json(body);
};
