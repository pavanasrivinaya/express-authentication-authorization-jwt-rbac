// Use Node's strict assertion API for precise integration-test checks.
const assert = require('node:assert/strict');
// Use Node's built-in test lifecycle, so no extra test package is required.
const { after, before, test } = require('node:test');
// jsonwebtoken creates an intentionally expired token for error-path testing.
const jwt = require('jsonwebtoken');

// Import the Express app without starting its normal port 3000 listener.
const { app } = require('../index');
// Clear the in-memory store before running this test file.
const userStore = require('../src/store/user.store');

// These values are assigned when the temporary test server starts.
let baseUrl;
let server;

// Start one server on an available localhost port before all tests.
before(async () => {
  userStore.clear();

  await new Promise((resolve, reject) => {
    server = app.listen(0, '127.0.0.1', (error) =>
      error ? reject(error) : resolve(),
    );
  });

  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

// Stop the temporary server after all tests finish.
after(async () => {
  if (!server?.listening) return;

  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

// Send a JSON request and return both the HTTP response and parsed JSON body.
async function request(
  path,
  { method = 'GET', body, token, authorization } = {},
) {
  const headers = { connection: 'close' };

  if (body) headers['content-type'] = 'application/json';
  if (token) headers.authorization = `Bearer ${token}`;
  if (authorization) headers.authorization = authorization;

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  return { response, body: await response.json() };
}

// Register a role and log it in, returning its signed JWT.
async function createSession(role) {
  const credentials = {
    name: `${role} demo`,
    email: `${role}@example.com`,
    password: 'secret123',
    role,
  };

  const registration = await request('/api/auth/register', {
    method: 'POST',
    body: credentials,
  });

  assert.equal(registration.response.status, 201);
  assert.equal(registration.body.user.role, role);
  assert.equal('passwordHash' in registration.body.user, false);

  const login = await request('/api/auth/login', {
    method: 'POST',
    body: { email: credentials.email, password: credentials.password },
  });

  assert.equal(login.response.status, 200);
  assert.ok(login.body.token);
  return {
    credentials,
    token: login.body.token,
    user: registration.body.user,
  };
}

// Verify registration, login, JWT errors, and every requested role rule.
test('admin/user can access home while operator is forbidden', async () => {
  const admin = await createSession('admin');
  const user = await createSession('user');
  const operator = await createSession('operator');

  const duplicate = await request('/api/auth/register', {
    method: 'POST',
    body: admin.credentials,
  });
  assert.equal(duplicate.response.status, 409);

  const invalidRole = await request('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Invalid role',
      email: 'invalid@example.com',
      password: 'secret123',
      role: 'superuser',
    },
  });
  assert.equal(invalidRole.response.status, 400);

  const invalidRoleType = await request('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Invalid role type',
      email: 'invalid-type@example.com',
      password: 'secret123',
      role: 123,
    },
  });
  assert.equal(invalidRoleType.response.status, 400);

  const defaultRole = await request('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Default role',
      email: 'default@example.com',
      password: 'secret123',
    },
  });
  assert.equal(defaultRole.response.status, 201);
  assert.equal(defaultRole.body.user.role, 'user');

  const missingRegisterField = await request('/api/auth/register', {
    method: 'POST',
    body: {
      email: 'missing-name@example.com',
      password: 'secret123',
    },
  });
  assert.equal(missingRegisterField.response.status, 400);
  assert.equal(missingRegisterField.body.error.code, 'VALIDATION_ERROR');
  assert.equal(
    missingRegisterField.body.error.message,
    'Name, email, and password are required',
  );

  const invalidEmail = await request('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Invalid email',
      email: 'not-an-email',
      password: 'secret123',
    },
  });
  assert.equal(invalidEmail.response.status, 400);
  assert.equal(invalidEmail.body.error.message, 'Enter a valid email address');

  const shortPassword = await request('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Short password',
      email: 'short@example.com',
      password: '12345',
    },
  });
  assert.equal(shortPassword.response.status, 400);
  assert.equal(
    shortPassword.body.error.message,
    'Password must be at least 6 characters long',
  );

  const cleanedInput = await request('/api/auth/register', {
    method: 'POST',
    body: {
      name: '  Joi User  ',
      email: '  JOI@EXAMPLE.COM  ',
      password: 'secret123',
      role: ' USER ',
      ignoredField: 'Joi should remove this',
    },
  });
  assert.equal(cleanedInput.response.status, 201);
  assert.equal(cleanedInput.body.user.name, 'Joi User');
  assert.equal(cleanedInput.body.user.email, 'joi@example.com');
  assert.equal(cleanedInput.body.user.role, 'user');
  assert.equal('ignoredField' in cleanedInput.body.user, false);
  assert.equal(
    'ignoredField' in userStore.findByEmail('joi@example.com'),
    false,
  );

  const missingLoginField = await request('/api/auth/login', {
    method: 'POST',
    body: { email: admin.credentials.email },
  });
  assert.equal(missingLoginField.response.status, 400);
  assert.equal(missingLoginField.body.error.code, 'VALIDATION_ERROR');
  assert.equal(
    missingLoginField.body.error.message,
    'Email and password are required',
  );

  const badLogin = await request('/api/auth/login', {
    method: 'POST',
    body: { email: admin.credentials.email, password: 'wrong-password' },
  });
  assert.equal(badLogin.response.status, 401);

  const missingToken = await request('/api/home');
  assert.equal(missingToken.response.status, 401);

  const invalidToken = await request('/api/home', { token: 'not-a-jwt' });
  assert.equal(invalidToken.response.status, 401);

  const malformedHeader = await request('/api/home', {
    authorization: 'Basic not-a-bearer-token',
  });
  assert.equal(malformedHeader.response.status, 401);
  assert.equal(malformedHeader.body.error.code, 'INVALID_AUTH_HEADER');

  const expiredToken = jwt.sign(
    { email: admin.user.email, role: admin.user.role },
    process.env.JWT_SECRET || 'local-development-secret',
    {
      algorithm: 'HS256',
      subject: admin.user.id,
      expiresIn: -1,
    },
  );
  const expiredTokenHome = await request('/api/home', { token: expiredToken });
  assert.equal(expiredTokenHome.response.status, 401);
  assert.equal(expiredTokenHome.body.error.code, 'TOKEN_EXPIRED');

  const malformedJsonResponse = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: {
      connection: 'close',
      'content-type': 'application/json',
    },
    body: '{not-valid-json',
  });
  const malformedJsonBody = await malformedJsonResponse.json();
  assert.equal(malformedJsonResponse.status, 400);
  assert.equal(malformedJsonBody.error.code, 'INVALID_JSON');

  const oversizedResponse = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: {
      connection: 'close',
      'content-type': 'application/json',
    },
    body: JSON.stringify({ data: 'x'.repeat(11 * 1024) }),
  });
  const oversizedBody = await oversizedResponse.json();
  assert.equal(oversizedResponse.status, 413);
  assert.equal(oversizedBody.error.code, 'PAYLOAD_TOO_LARGE');

  const adminHome = await request('/api/home', { token: admin.token });
  assert.equal(adminHome.response.status, 200);
  assert.equal(adminHome.body.user.role, 'admin');

  const userHome = await request('/api/home', { token: user.token });
  assert.equal(userHome.response.status, 200);
  assert.equal(userHome.body.user.role, 'user');

  const operatorHome = await request('/api/home', { token: operator.token });
  assert.equal(operatorHome.response.status, 403);
  assert.equal(operatorHome.body.error.code, 'FORBIDDEN');
});
