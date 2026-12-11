/**
 * Application error with an HTTP status code. Thrown from controllers /
 * services and rendered by the central error handler.
 */
class AppError extends Error {
  constructor(message, statusCode = 400, details) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    if (details) this.details = details;
  }
}

module.exports = AppError;
