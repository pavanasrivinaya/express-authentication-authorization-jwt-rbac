// Load users after token verification instead of trusting token data by itself.
const userStore = require('../store/user.store');
// AppError lets the global error handler return consistent JSON errors.
const { AppError } = require('../utils/app-error');
// verifyToken wraps jwt.verify with the expected secret and algorithm.
const { verifyToken } = require('../utils/token');

// Authenticate every request that needs a logged-in user.
function authenticateToken(req, _res, next) {
  // Read the standard Authorization HTTP header.
  const authorization = req.get('authorization');

  // A protected route cannot continue without an Authorization header.
  if (!authorization) {
    return next(
      new AppError('Bearer token is required', 401, 'TOKEN_REQUIRED'),
    );
  }

  // Split "Bearer eyJ..." into its authentication scheme and token value.
  const [scheme, token, extraValue] = authorization.trim().split(/\s+/);

  // Reject malformed headers, other schemes, empty tokens, or extra values.
  if (
    scheme?.toLowerCase() !== 'bearer' ||
    !token ||
    extraValue
  ) {
    return next(
      new AppError(
        'Authorization must use: Bearer <token>',
        401,
        'INVALID_AUTH_HEADER',
      ),
    );
  }

  try {
    // jwt.verify checks the signature, HS256 algorithm, and expiration time.
    // It throws an error when the token was changed, expired, or signed incorrectly.
    const payload = verifyToken(token);

    // Validate the identity fields expected from tokens created by this API.
    if (
      typeof payload !== 'object' ||
      typeof payload.sub !== 'string' ||
      typeof payload.email !== 'string' ||
      typeof payload.role !== 'string'
    ) {
      throw new AppError('Invalid token payload', 401, 'INVALID_TOKEN');
    }

    // Reload the user so deleted users and changed roles invalidate old token access.
    const storedUser = userStore.findByEmail(payload.email);

    // Ensure the signed subject, email lookup, and current role still match.
    if (
      !storedUser ||
      storedUser.id !== payload.sub ||
      storedUser.role !== payload.role
    ) {
      throw new AppError('Invalid token', 401, 'INVALID_TOKEN');
    }

    // Attach only safe fields for later role middleware and controllers.
    req.user = {
      id: storedUser.id,
      name: storedUser.name,
      email: storedUser.email,
      role: storedUser.role,
    };

    // Continue to the next middleware after successful authentication.
    return next();
  } catch (error) {
    // Keep intentional AppError details created above.
    if (error instanceof AppError) return next(error);

    // jsonwebtoken uses TokenExpiredError when the exp timestamp has passed.
    if (error.name === 'TokenExpiredError') {
      return next(new AppError('Token has expired', 401, 'TOKEN_EXPIRED'));
    }

    // JsonWebTokenError and NotBeforeError both mean the token cannot be accepted.
    if (
      error.name === 'JsonWebTokenError' ||
      error.name === 'NotBeforeError'
    ) {
      return next(new AppError('Invalid token', 401, 'INVALID_TOKEN'));
    }

    // Forward unexpected failures as 500 errors rather than hiding them.
    return next(error);
  }
}

// Export the authentication middleware for protected routers.
module.exports = { authenticateToken };
