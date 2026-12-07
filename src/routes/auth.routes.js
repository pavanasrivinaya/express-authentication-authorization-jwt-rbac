// Express Router keeps authentication URLs separate from application setup.
const { Router } = require('express');

// Controllers translate HTTP requests into service calls and HTTP responses.
const {
  login,
  register,
} = require('../controllers/auth.controller');

// Create a router dedicated to authentication endpoints.
const router = Router();

// Register a new admin, user, or operator for this learning demo.
router.post('/register', register);
// Check credentials and return a signed JWT access token.
router.post('/login', login);

// Export the router so app.js can mount it at /api/auth.
module.exports = router;
