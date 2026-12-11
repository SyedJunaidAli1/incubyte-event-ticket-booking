const AppError = require('../utils/AppError');

/** Catch-all for unknown routes. */
function notFound(req, res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

/** Central error handler: normalises every error into a JSON response. */
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details;

  // Mongoose duplicate key (e.g. unique event code or email)
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'value';
    message = `Duplicate ${field}: that ${field} already exists`;
  }

  // Mongoose schema validation
  if (err.name === 'ValidationError') {
    statusCode = 400;
    details = Object.values(err.errors).map((e) => e.message);
    message = 'Validation failed';
  }

  // Invalid ObjectId in route params
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  // Zod validation
  if (err.name === 'ZodError') {
    statusCode = 400;
    details = err.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
    message = 'Validation failed';
  }

  if (statusCode >= 500) {
    // eslint-disable-next-line no-console
    console.error(err);
  }

  const body = { message };
  if (details) body.details = details;
  res.status(statusCode).json(body);
}

module.exports = { notFound, errorHandler };
