// AppError represents a forbidden authorization decision as HTTP 403.
const { AppError } = require('../utils/app-error');

// Build reusable authorization middleware for any list of permitted roles.
function allowRoles(...allowedRoles) {
  // Return the actual Express middleware that will run for each request.
  return function authorizeRole(req, _res, next) {
    // This defensive check catches incorrect route middleware ordering.
    if (!req.user) {
      return next(
        new AppError('Authentication is required', 401, 'UNAUTHENTICATED'),
      );
    }

    // A valid user can still be forbidden from a specific resource.
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          `Role "${req.user.role}" cannot access this route`,
          403,
          'FORBIDDEN',
        ),
      );
    }

    // The role is allowed, so continue to the route controller.
    return next();
  };
}

// Export the middleware factory for any role-protected route.
module.exports = { allowRoles };
