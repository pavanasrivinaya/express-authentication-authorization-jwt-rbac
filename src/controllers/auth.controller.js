// The service owns registration, password checking, and token creation logic.
const authService = require('../services/auth.service');

// Handle POST /api/auth/register.
async function register(req, res, next) {
  try {
    // Pass the parsed JSON body to the service and wait for password hashing.
    const user = await authService.register(req.body);

    // HTTP 201 means a new resource was created successfully.
    return res.status(201).json({
      message: 'Registration successful',
      user,
    });
  } catch (error) {
    // Forward validation, duplicate-user, or unexpected errors to errorHandler.
    return next(error);
  }
}

// Handle POST /api/auth/login.
async function login(req, res, next) {
  try {
    // Validate credentials and create a signed JWT inside the service.
    const result = await authService.login(req.body);

    // Return the token and safe user fields; the password hash is never returned.
    return res.json({
      message: 'Login successful',
      ...result,
    });
  } catch (error) {
    // Forward invalid credentials or server errors to centralized handling.
    return next(error);
  }
}

// Export both controller functions for the authentication router.
module.exports = { login, register };
