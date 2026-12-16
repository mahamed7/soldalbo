class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    if (details !== undefined) this.details = details;
  }

  static badRequest(message = 'Invalid request', details) {
    return new ApiError(400, 'VALIDATION_ERROR', message, details);
  }

  static unauthenticated(message = 'Please log in') {
    return new ApiError(401, 'UNAUTHENTICATED', message);
  }

  static invalidCredentials() {
    return new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid credentials');
  }

  static forbidden(message = 'You do not have access to this') {
    return new ApiError(403, 'FORBIDDEN', message);
  }

  static notFound(message = 'Not found') {
    return new ApiError(404, 'NOT_FOUND', message);
  }

  static conflict(message = 'Already exists', details) {
    return new ApiError(409, 'CONFLICT', message, details);
  }

  static invalidTransition(message = 'This status change is not allowed') {
    return new ApiError(409, 'INVALID_STATUS_TRANSITION', message);
  }

  static unavailable(message = 'The service is temporarily unavailable. Please try again soon.') {
    return new ApiError(503, 'SERVICE_UNAVAILABLE', message);
  }

  static unprocessable(code, message, details) {
    return new ApiError(422, code, message, details);
  }
}

module.exports = ApiError;
