// Extend Error so expected API failures can carry HTTP metadata.
class AppError extends Error {
  // Receive a readable message, HTTP status, and stable client-facing code.
  constructor(message, statusCode, code) {
    // Initialize the standard Error message and stack trace.
    super(message);
    // Give logs a useful error class name.
    this.name = 'AppError';
    // Tell error middleware which HTTP response status to use.
    this.statusCode = statusCode;
    // Give frontend code a reliable value such as INVALID_TOKEN.
    this.code = code;
  }
}

// Export the custom error for services and middleware.
module.exports = { AppError };
