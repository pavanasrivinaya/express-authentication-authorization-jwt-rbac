// AppError is used for expected operational errors such as 404 responses.
const { AppError } = require('../utils/app-error');

// Run when no earlier route matched the requested method and URL.
function notFoundHandler(req, _res, next) {
  // Forward a 404 error so every error uses the same JSON response shape.
  return next(
    new AppError(
      `Route ${req.method} ${req.originalUrl} was not found`,
      404,
      'ROUTE_NOT_FOUND',
    ),
  );
}

// Express recognizes four arguments as centralized error-handling middleware.
function errorHandler(error, _req, res, _next) {
  // express.json creates this SyntaxError when a request contains malformed JSON.
  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    return res.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'Request body must contain valid JSON',
      },
    });
  }

  // express.json creates this error when the request exceeds the 10 KB limit.
  if (error.type === 'entity.too.large') {
    return res.status(413).json({
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Request body must be 10 KB or smaller',
      },
    });
  }

  // Expected AppErrors supply their intended status; unknown errors become 500.
  const statusCode = error.statusCode || 500;
  // Never expose internal exception details to an API client.
  const message =
    statusCode === 500 ? 'Internal server error' : error.message;
  // Stable codes are easier for frontend applications to handle than messages.
  const code = error.code || 'INTERNAL_SERVER_ERROR';

  // Log unexpected errors for server-side diagnosis.
  if (statusCode === 500) console.error(error);

  // Send one consistent JSON error format for all API failures.
  return res.status(statusCode).json({ error: { code, message } });
}

// Export both final middleware functions for app.js.
module.exports = { errorHandler, notFoundHandler };
