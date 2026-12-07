// randomUUID creates a unique identifier for each registered user.
const { randomUUID } = require('crypto');

// The store is the single place that owns the in-memory user collection.
const userStore = require('../store/user.store');
// AppError carries an HTTP status and stable error code to error middleware.
const { AppError } = require('../utils/app-error');
// Password helpers hash new passwords and safely compare login passwords.
const { hashPassword, passwordMatches } = require('../utils/password');
// signToken creates the JWT returned after a successful login.
const { signToken } = require('../utils/token');
// Validation normalizes input and rejects invalid values before business logic.
const {
  validateLoginInput,
  validateRegistrationInput,
} = require('../utils/validation');

// Remove the password hash before a user object leaves the service layer.
function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

// Register and store a new user.
async function register(input) {
  // Normalize and validate name, email, password, and role.
  const { name, email, password, role } = validateRegistrationInput(input);

  // Email addresses are unique identifiers in this small demo.
  if (userStore.findByEmail(email)) {
    throw new AppError(
      'Email is already registered',
      409,
      'EMAIL_ALREADY_REGISTERED',
    );
  }

  // Hashing protects the original password; the plain password is never stored.
  const passwordHash = await hashPassword(password);

  // Build the private user record that will be saved in memory.
  const user = {
    id: randomUUID(),
    name,
    email,
    passwordHash,
    role,
  };

  // add() checks uniqueness again after asynchronous password hashing finishes.
  if (!userStore.add(user)) {
    throw new AppError(
      'Email is already registered',
      409,
      'EMAIL_ALREADY_REGISTERED',
    );
  }

  // Return only fields that are safe to expose through the API.
  return publicUser(user);
}

// Authenticate a user and issue an access token.
async function login(input) {
  // Normalize the email and ensure both login fields are present.
  const { email, password } = validateLoginInput(input);
  // Find the private user record, including its password hash.
  const user = userStore.findByEmail(email);

  // Compare the supplied password with the stored scrypt hash.
  if (!user || !(await passwordMatches(password, user.passwordHash))) {
    // Use one message for both cases so the response does not reveal registered emails.
    throw new AppError(
      'Invalid email or password',
      401,
      'INVALID_CREDENTIALS',
    );
  }

  // jwt.sign is used inside signToken to create a tamper-evident access token.
  const token = signToken(user);

  // Return the access token plus public user information.
  return { token, user: publicUser(user) };
}

// Export service functions for the controller.
module.exports = { login, register };
