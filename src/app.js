// CORS allows a browser frontend on another origin to call this API.
const cors = require('cors');
// Express supplies routing, middleware, request, and response helpers.
const express = require('express');

// Import the centralized error middleware used after all routes.
const {
  errorHandler,
  notFoundHandler,
} = require('./middleware/error.middleware');
// Import the public registration and login routes.
const authRoutes = require('./routes/auth.routes');
// Import the JWT-protected home route.
const homeRoutes = require('./routes/home.routes');

// Create one Express application instance.
const app = express();

// Remove the header that advertises Express, which reveals unnecessary information.
app.disable('x-powered-by');
// Add CORS headers to responses so a separate frontend can use the API.
app.use(cors());
// Parse JSON request bodies and reject bodies larger than 10 KB.
app.use(express.json({ limit: '10kb' }));

// Provide a public description of the available REST endpoints.
app.get('/', (_req, res) => {
  // Return JSON because this project is an API, not a server-rendered website.
  res.json({
    message: 'JWT role-based REST API is running',
    endpoints: {
      register: 'POST /api/auth/register',
      login: 'POST /api/auth/login',
      home: 'GET /api/home (admin and user only)',
    },
  });
});

// Mount registration and login under the /api/auth URL prefix.
app.use('/api/auth', authRoutes);
// Mount the protected home endpoint under /api/home.
app.use('/api/home', homeRoutes);

// Convert every unknown URL into a consistent JSON 404 error.
app.use(notFoundHandler);
// Keep this last so it can format errors produced by every earlier middleware.
app.use(errorHandler);

// Export the configured app without starting a network listener here.
module.exports = { app };
