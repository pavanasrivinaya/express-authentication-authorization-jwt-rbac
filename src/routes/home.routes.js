// Express Router keeps the home endpoint in its own small module.
const { Router } = require('express');

// The controller creates the successful home response.
const { getHome } = require('../controllers/home.controller');
// Authentication verifies the JWT and adds the current user to req.user.
const { authenticateToken } = require('../middleware/auth.middleware');
// Authorization checks whether that authenticated user's role is permitted.
const { allowRoles } = require('../middleware/role.middleware');

// Create a router that will be mounted at /api/home.
const router = Router();

// Middleware runs from left to right:
// 1. authenticateToken rejects missing, invalid, or expired JWTs with 401.
// 2. allowRoles permits admin/user and rejects operator with 403.
// 3. getHome runs only after both security checks succeed.
router.get('/', authenticateToken, allowRoles('admin', 'user'), getHome);

// Export the protected router for app.js.
module.exports = router;
