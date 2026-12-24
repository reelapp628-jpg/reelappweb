/**
 * Zod validation middleware.
 *
 * validate(schema, source) parses req.body (default), req.query or req.params.
 * On success the parsed (and coerced) value replaces the raw input; on failure
 * a 422 ApiError with per-field messages is passed to the error handler.
 */
const { ZodError } = require('zod');
const ApiError = require('../utils/ApiError');

/** Converts Zod issues into the { field, message } shape the apps render. */
function formatIssues(error) {
  return error.issues.map((issue) => ({
    field: issue.path.join('.') || 'body',
    message: issue.message,
  }));
}

/** Returns an Express middleware that validates one request section. */
function validate(schema, source = 'body') {
  return function validateMiddleware(req, _res, next) {
    try {
      const value = schema.parse(req[source]);
      req[source] = value;
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        next(new ApiError(422, 'Please check the highlighted fields.', formatIssues(error)));
        return;
      }
      next(error);
    }
  };
}

module.exports = { validate, formatIssues };
