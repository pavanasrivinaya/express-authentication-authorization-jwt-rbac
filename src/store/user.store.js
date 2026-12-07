// Map provides a very small in-memory database keyed by normalized email.
const usersByEmail = new Map();

// Add a user only when the email is not already present.
function add(user) {
  // Return false so the service can report a duplicate registration.
  if (usersByEmail.has(user.email)) return false;

  // Store the private record, including its password hash.
  usersByEmail.set(user.email, user);
  // Return true to confirm that the record was created.
  return true;
}

// Find the private user record used by login and token middleware.
function findByEmail(email) {
  return usersByEmail.get(email);
}

// Clear all records so each automated test starts with an empty store.
function clear() {
  usersByEmail.clear();
}

// Export only the small data-access API used by the rest of the project.
module.exports = { add, clear, findByEmail };
