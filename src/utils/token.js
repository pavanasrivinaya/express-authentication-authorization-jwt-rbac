// jsonwebtoken implements JWT creation (sign) and validation (verify).
const jwt = require('jsonwebtoken');

// A production server must never fall back to a predictable signing secret.
if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set when NODE_ENV=production');
}

// Use an environment secret, with a clearly development-only local fallback.
const JWT_SECRET = process.env.JWT_SECRET || 'local-development-secret';
// Every token automatically expires one hour after jwt.sign creates it.
const JWT_EXPIRES_IN = '1h';

// Create a signed JWT after a successful login.
function signToken(user) {
  // jwt.sign does not encrypt the payload; clients can read it.
  // Its signature proves that the payload was not changed after this server issued it.
  return jwt.sign(
    // Include only identity/authorization claims, never a password or password hash.
    { email: user.email, role: user.role },
    // The secret is known only by the server and creates the cryptographic signature.
    JWT_SECRET,
    {
      // Pin the signing algorithm instead of accepting an implicit default.
      algorithm: 'HS256',
      // `sub` is the standard JWT subject claim and identifies this user.
      subject: user.id,
      // `exp` is generated from this value and limits damage from a stolen token.
      expiresIn: JWT_EXPIRES_IN,
    },
  );
}

// Validate and decode a token received in an Authorization header.
function verifyToken(token) {
  // jwt.verify recomputes the signature, checks expiration, and returns the payload.
  // It throws when the token is forged, malformed, expired, or uses another algorithm.
  return jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
}

// Export narrow helpers so other files never need direct access to the secret.
module.exports = { signToken, verifyToken };
