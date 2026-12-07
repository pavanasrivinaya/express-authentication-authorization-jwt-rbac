// Node's built-in crypto module provides secure random salts and scrypt hashing.
const crypto = require('crypto');
// promisify lets us await the callback-based crypto.scrypt function.
const { promisify } = require('util');

// Create an asynchronous promise-returning version of scrypt.
const scrypt = promisify(crypto.scrypt);

// Convert a plain password into a salted one-way hash for storage.
async function hashPassword(password) {
  // A unique random salt prevents equal passwords from producing equal hashes.
  const salt = crypto.randomBytes(16).toString('hex');
  // Derive 64 bytes using the intentionally expensive scrypt algorithm.
  const hash = await scrypt(password, salt, 64);
  // Store both values because the same salt is required during login comparison.
  return `${salt}:${hash.toString('hex')}`;
}

// Safely check a plain login password against a stored salted hash.
async function passwordMatches(password, storedPassword) {
  // Separate the saved salt and hash at the delimiter created above.
  const [salt, storedHash] = storedPassword.split(':');
  // Hash the supplied password again using the original salt.
  const candidateHash = await scrypt(password, salt, 64);
  // Convert the saved hexadecimal hash into bytes for secure comparison.
  const storedHashBuffer = Buffer.from(storedHash, 'hex');

  // timingSafeEqual avoids leaking where two hashes first differ.
  return (
    candidateHash.length === storedHashBuffer.length &&
    crypto.timingSafeEqual(candidateHash, storedHashBuffer)
  );
}

// Export both password utilities for the authentication service.
module.exports = { hashPassword, passwordMatches };
