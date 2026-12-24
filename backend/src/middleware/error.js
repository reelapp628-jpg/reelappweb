/**
 * Central error handling.
 *
 * - notFound: turns any unmatched route into a 404 ApiError.
 * - errorHandler: converts Zod, Mongoose, duplicate-key and cast errors into
 *   consistent JSON responses, logs unexpected 5xx errors, and hides stack
 *   traces in production.
 */
const mongoose = require('mongoose');
const { ZodError } = require('zod');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');
const { formatIssues } = require('./validate');

// Any URL that didn't match a route ends up here.
function notFound(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// Express recognises error middleware by its 4 parameters (keep _next).
// eslint-disable-next-line no-unused-vars
function errorHandler(error, _req, res, _next) {
  let statusCode = error.statusCode || 500;
  let message = error.message || 'Something went wrong';
  // Validation errors carry a per-field list (see middleware/validate.js).
  let details = Array.isArray(error.details) ? error.details : undefined;

  if (error instanceof ZodError) {
    // Request body/query failed a Zod schema.
    statusCode = 422;
    message = 'Please check the highlighted fields.';
    details = formatIssues(error);
  } else if (error.name === 'ValidationError' && error instanceof mongoose.Error) {
    // Mongoose schema validation failed.
    statusCode = 422;
    message = 'Please check the highlighted fields.';
    details = Object.values(error.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
  } else if (error.code === 11000) {
    // MongoDB duplicate key (unique email, handle, etc.).
    statusCode = 409;
    const field = Object.keys(error.keyPattern || {})[0] || 'value';
    message =
      field === 'email'
        ? 'An account with this email already exists.'
        : `A record with this ${field} already exists.`;
  } else if (error.name === 'CastError') {
    // Malformed ObjectId or similar identifier.
    statusCode = 400;
    message = 'Invalid identifier supplied.';
  }

  // Unexpected server errors (bugs, DB outages) are logged for the developer.
  if (!error.isOperational && statusCode >= 500 && !env.isProduction) {
    logger.error(error.stack || error.message || String(error));
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(details ? { errors: details } : {}),
    // Include stack only in development so production responses stay clean.
    ...(!env.isProduction && statusCode >= 500 ? { stack: error.stack } : {}),
  });
}

module.exports = { notFound, errorHandler };
