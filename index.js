// Import the configured Express application from the src folder.
const { app } = require('./src/app');

// Use the PORT environment variable when provided, otherwise use port 3000.
const PORT = Number(process.env.PORT) || 3000;

// Start the HTTP server only when this file is executed directly with `node index.js`.
// This check prevents the test suite from starting a second server when it imports app.
if (require.main === module) {
  // Ask Express to listen for incoming HTTP requests.
  app.listen(PORT, (error) => {
    // Express 5 passes startup errors, such as an unavailable port, to this callback.
    if (error) {
      // Print a useful startup error and tell Node to exit with a failure status.
      console.error('Could not start the server:', error.message);
      process.exitCode = 1;
      return;
    }

    // Warn developers when the safe environment-based JWT secret was not provided.
    if (!process.env.JWT_SECRET) {
      console.warn(
        'JWT_SECRET is not set; using a development-only secret. Set it in production.',
      );
    }

    // Confirm the address after the server has started successfully.
    console.log(`REST API running at http://localhost:${PORT}`);
  });
}

// Export app so integration tests can start it on a temporary port.
module.exports = { app };
