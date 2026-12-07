# JWT Role-Based REST API

A fully commented Node.js and Express learning project that demonstrates:

- User registration
- Schema-based request validation with Joi
- Secure password hashing
- User login
- JWT creation with `jwt.sign()`
- JWT validation with `jwt.verify()`
- Authentication middleware
- Role-based authorization middleware
- Centralized REST API error handling
- A protected home-page API

This project uses REST APIs only. It does not use GraphQL.

> **Yes—both security layers are implemented:** JWT handles
> **authentication** (proving who the user is), while roles handle
> **authorization** (deciding what that user may access).

## What exactly is in this repository?

| Area | What is implemented | Main file |
| --- | --- | --- |
| REST API | Register, login, and protected home endpoints | [`src/routes`](src/routes) |
| Request validation | Joi schemas, defaults, normalization, and unknown-field removal | [`validation.js`](src/utils/validation.js) |
| Password security | Random salts, scrypt hashes, and timing-safe comparison | [`password.js`](src/utils/password.js) |
| JWT authentication | HS256 signing, one-hour expiry, Bearer parsing, and verification | [`token.js`](src/utils/token.js) |
| Authentication middleware | Verifies JWT, reloads user, and creates `req.user` | [`auth.middleware.js`](src/middleware/auth.middleware.js) |
| Role authorization | Allows `admin`/`user`; rejects `operator` with 403 | [`role.middleware.js`](src/middleware/role.middleware.js) |
| Error handling | Consistent JSON errors for validation, auth, routes, and server errors | [`error.middleware.js`](src/middleware/error.middleware.js) |
| User storage | In-memory `usersByEmail` Map | [`user.store.js`](src/store/user.store.js) |
| Automated testing | Real HTTP tests for roles, JWTs, Joi, JSON, and errors | [`rest.test.js`](test/rest.test.js) |
| Documentation | Beginner guide, Postman/curl examples, method reference, and flowcharts | [`README.md`](README.md) |

### Authentication and authorization at a glance

```mermaid
flowchart TD
    A["Register"] --> B["Joi validates input"]
    B --> C["Password is hashed and user is stored"]
    D["Login"] --> E["Email and password are checked"]
    E --> F["jwt.sign creates a one-hour token"]
    F --> G["Client sends an Authorization Bearer token"]
    G --> H["authenticateToken middleware"]
    H --> I{"Does jwt.verify succeed?"}
    I -->|No| J["401 - Unauthenticated"]
    I -->|Yes| K["Load user and set req.user"]
    K --> L["allowRoles checks admin and user"]
    L --> M{"What is the current role?"}
    M -->|Admin or user| N["200 - Protected home data"]
    M -->|Operator| O["403 - Forbidden"]
```

> Important: users are stored in memory, so all registered users disappear
> whenever the server restarts. Existing JWTs also lose access after a restart
> because authentication middleware can no longer find their user record.

## Table of contents

1. [What exactly is in this repository?](#what-exactly-is-in-this-repository)
2. [Beginner: start here](#beginner-start-here)
3. [What the project does](#what-the-project-does)
4. [Libraries and built-in modules](#libraries-and-built-in-modules)
5. [Architecture](#architecture)
6. [Project structure](#project-structure)
7. [Installation and startup](#installation-and-startup)
8. [Available routes](#available-routes)
9. [Role access rules](#role-access-rules)
10. [Complete request flowcharts](#complete-request-flowcharts)
11. [How JWT works](#how-jwt-works)
12. [How passwords are protected](#how-passwords-are-protected)
13. [How Joi validation works](#how-joi-validation-works)
14. [API examples](#api-examples)
15. [Methods and functions](#methods-and-functions)
16. [Error handling](#error-handling)
17. [Automated tests](#automated-tests)
18. [Security notes and limitations](#security-notes-and-limitations)

## Beginner: start here

You do not need to know authentication before reading this project. Start with
this section, run the three requests in Postman, and then read the files in the
recommended order below.

### A school analogy

Imagine this API is a school:

| Project concept | School example |
| --- | --- |
| Registration | A student joins the school and receives a school record. |
| Login | The student proves who they are using private credentials. |
| JWT | A signed student ID card issued after a successful login. |
| Authentication | A security guard checks that the ID card is genuine. |
| Authorization | The guard checks whether that student may enter a particular room. |
| Role | The type of person: admin, user, or operator. |
| Middleware | A security checkpoint that runs before the classroom/route. |
| Protected route | A room that cannot be entered without an accepted ID and role. |

The two most important words are:

- **Authentication:** “Who are you?” In this project, `authenticateToken`
  verifies the JWT and identifies the user.
- **Authorization:** “What are you allowed to do?” In this project,
  `allowRoles('admin', 'user')` decides who may access the home route.

A valid `operator` is authenticated because their token is genuine, but they
are not authorized to enter `/api/home`.

### Beginner glossary

| Word | Plain-language meaning |
| --- | --- |
| Client | The program sending a request, such as Postman, a browser, or a frontend. |
| Server | This Node.js application, which receives requests and sends responses. |
| API | A defined way for programs to communicate. |
| REST | An API style that uses URLs and HTTP methods such as GET and POST. |
| Route/endpoint | A method and URL together, such as `GET /api/home`. |
| HTTP method | The action type. GET reads data; POST sends/creates data. |
| Request | Information sent by the client to the server. |
| Response | Information and a status code returned by the server. |
| JSON | The text data format used for request and response objects. |
| Header | Extra request information, such as `Authorization` or `Content-Type`. |
| Body | The main data sent with a POST request. |
| Status code | A number describing the result, such as 200, 401, or 403. |
| Middleware | A function that runs between receiving a request and the controller. |
| Validation schema | A list of rules describing which fields and values are accepted. |
| Joi | The validation library that checks request bodies against schemas. |
| `req` | Express's request object containing headers, body, URL, and user data. |
| `res` | Express's response object used to return status codes and JSON. |
| `next()` | Tells Express to continue to the next middleware/controller. |
| Controller | Handles HTTP input/output and calls a service. |
| Service | Contains the main application/business rules. |
| Store | The place where this demo keeps users. |
| Password hash | A one-way value created from a password; it is not the password. |
| Salt | Random data added before hashing so equal passwords get different hashes. |
| Token | A value the client presents to prove a previous login succeeded. |
| JWT | A signed token containing readable claims and a tamper-detecting signature. |
| Secret | Private server text used to sign and verify JWTs. |
| Role | A label such as admin, user, or operator used for permission checks. |
| Authentication | Verifying identity. |
| Authorization | Checking permissions after identity is known. |
| Environment variable | Configuration passed outside the code, such as `JWT_SECRET`. |

### JavaScript patterns used here

| Syntax | Meaning |
| --- | --- |
| `const value = ...` | Creates a variable that will not be reassigned. |
| `require('./file')` | Imports code from another CommonJS module. |
| `module.exports = ...` | Makes code available to other files. |
| `async` / `await` | Waits for work such as password hashing to finish. |
| `try` / `catch` | Handles an operation that may throw an error. |
| `{ email, password }` | Destructures named properties from an object. |
| `...result` | Copies/spreads properties from one object into another. |
| `input?.role` | Optional chaining; safely reads a value that might not exist. |

### The shortest possible flow

```text
Register -> Login -> Receive JWT -> Send Bearer JWT -> Verify JWT
         -> Check role -> Return home data or an error
```

### Where is user data stored?

Open [`src/store/user.store.js`](src/store/user.store.js). The data lives in:

```js
const usersByEmail = new Map();
```

- The **Map key** is the normalized email, for example `user@example.com`.
- The **Map value** is the private user object containing `id`, `name`,
  `email`, `passwordHash`, and `role`.
- The Map exists only in the Node.js process's RAM.
- Restarting the server creates a new empty Map.
- A JWT issued before restart will no longer work because its user record is
  gone.

### Read the code in this order

Reading in this order follows one request from server startup to response:

1. [`index.js`](index.js) — starts the server.
2. [`src/app.js`](src/app.js) — configures Express and mounts routes.
3. [`src/routes/auth.routes.js`](src/routes/auth.routes.js) — register/login URLs.
4. [`src/controllers/auth.controller.js`](src/controllers/auth.controller.js) — HTTP handling.
5. [`src/services/auth.service.js`](src/services/auth.service.js) — registration/login rules.
6. [`src/utils/validation.js`](src/utils/validation.js) — Joi request schemas.
7. [`src/store/user.store.js`](src/store/user.store.js) — in-memory user data.
8. [`src/utils/password.js`](src/utils/password.js) — hashing and comparison.
9. [`src/utils/token.js`](src/utils/token.js) — `jwt.sign()` and `jwt.verify()`.
10. [`src/middleware/auth.middleware.js`](src/middleware/auth.middleware.js) — JWT authentication.
11. [`src/middleware/role.middleware.js`](src/middleware/role.middleware.js) — authorization.
12. [`src/routes/home.routes.js`](src/routes/home.routes.js) — protected route order.
13. [`src/middleware/error.middleware.js`](src/middleware/error.middleware.js) — error responses.
14. [`test/rest.test.js`](test/rest.test.js) — executable examples of every main case.

Comments directly above the code explain why each import, variable, condition,
JWT operation, middleware call, and response exists.

### First Postman walkthrough

1. Start the API:

   ```bash
   JWT_SECRET="learning-secret-change-later" npm start
   ```

2. In Postman, create a **POST** request to:

   ```text
   http://localhost:3000/api/auth/register
   ```

3. Select **Body → raw → JSON** and enter:

   ```json
   {
     "name": "Student User",
     "email": "student@example.com",
     "password": "secret123",
     "role": "user"
   }
   ```

4. Create another **POST** request to
   `http://localhost:3000/api/auth/login` with:

   ```json
   {
     "email": "student@example.com",
     "password": "secret123"
   }
   ```

5. Copy the `token` from the login response.
6. Create a **GET** request to `http://localhost:3000/api/home`.
7. Open **Authorization**, choose **Bearer Token**, and paste the token.
8. Send the request. A `user` receives `200 OK`.
9. Repeat registration/login with a new email and `"role": "operator"`.
10. Use the operator token on the home request. It receives `403 Forbidden`.

If the server restarts during this exercise, register the users again.

### Small exercises after it works

1. Change `expiresIn: '1h'` to `'10m'` in `src/utils/token.js`.
2. Change `allowRoles('admin', 'user')` to `allowRoles('admin')`.
3. Add a new protected `GET /api/profile` route.
4. Add another role and update validation plus role middleware.
5. Remove the Authorization header and observe `401 TOKEN_REQUIRED`.
6. Use a valid operator token and compare its `403 FORBIDDEN` response.
7. Run `npm test`, change a rule, and observe which assertion fails.

## What the project does

The normal application flow is:

1. A client registers a user with a name, email, password, and role.
2. Joi schemas validate and normalize the input.
3. The server hashes the password with `scrypt` and stores only the hash.
4. The client logs in using email and password.
5. The server checks the password and signs a JWT.
6. The client sends that token as `Authorization: Bearer <token>`.
7. Authentication middleware verifies the JWT.
8. Role middleware checks whether the user can access the route.
9. `admin` and `user` receive the protected home data.
10. `operator` receives `403 Forbidden`.

## Libraries and built-in modules

### Installed libraries

| Library | Version | Purpose |
| --- | --- | --- |
| `express` | `5.3.0` | Creates the HTTP server, REST routes, middleware pipeline, request objects, and responses. |
| `cors` | `2.8.6` | Adds Cross-Origin Resource Sharing headers. The current default configuration permits every origin. |
| `joi` | `17.13.9` | Validates and normalizes register/login request bodies using declarative schemas. |
| `jsonwebtoken` | `9.0.3` | Creates JWTs with `jwt.sign()` and validates them with `jwt.verify()`. |

### Node.js built-in modules

| Module | Used for |
| --- | --- |
| `crypto.randomUUID()` | Creates a unique ID for every registered user. |
| `crypto.randomBytes()` | Creates a random salt for password hashing. |
| `crypto.scrypt()` | Creates a slow, one-way password hash. |
| `crypto.timingSafeEqual()` | Compares password hashes without leaking where they differ. |
| `util.promisify()` | Converts callback-based `scrypt` into an awaitable Promise. |
| `node:test` | Runs the integration test without another testing library. |
| `node:assert/strict` | Checks expected test values and HTTP responses. |

The project does not use a database, ORM, GraphQL, cookies, sessions, or a
`.env` loader.

## Architecture

Each layer has one responsibility:

```mermaid
flowchart LR
    Client["Client or frontend"] --> App["Express application"]
    App --> Routes["REST routes"]

    Routes --> AuthController["Authentication controller"]
    Routes --> AuthMiddleware["JWT authentication middleware"]

    AuthController --> AuthService["Authentication service"]
    AuthService --> Validation["Joi validation schemas"]
    AuthService --> Password["Password utilities"]
    AuthService --> Token["JWT utilities"]
    AuthService --> Store["In-memory user store"]

    AuthMiddleware --> Token
    AuthMiddleware --> Store
    AuthMiddleware --> RoleMiddleware["Role authorization middleware"]
    RoleMiddleware --> HomeController["Home controller"]
    HomeController --> HomeService["Home service"]

    Routes --> ErrorMiddleware["Central error middleware"]
```

The important separation is:

- **Routes** decide which URL and HTTP method call which middleware/controller.
- **Controllers** translate HTTP requests into service calls and responses.
- **Services** contain application and authentication rules.
- **Middleware** handles JWT authentication, role authorization, and errors.
- **Utilities** contain Joi schemas plus reusable password, JWT, and error helpers.
- **Store** holds users in memory.

## Project structure

```text
auth/
├── .gitignore
├── index.js
├── package.json
├── package-lock.json
├── README.md
├── src/
│   ├── app.js
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   └── home.controller.js
│   ├── middleware/
│   │   ├── auth.middleware.js
│   │   ├── error.middleware.js
│   │   └── role.middleware.js
│   ├── routes/
│   │   ├── auth.routes.js
│   │   └── home.routes.js
│   ├── services/
│   │   ├── auth.service.js
│   │   └── home.service.js
│   ├── store/
│   │   └── user.store.js
│   └── utils/
│       ├── app-error.js
│       ├── password.js
│       ├── token.js
│       └── validation.js
└── test/
    └── rest.test.js
```

## Installation and startup

### Requirements

- Node.js 18 or newer
- npm

### Install dependencies

```bash
npm install
```

### Start normally

Provide a long, private JWT secret:

```bash
JWT_SECRET="replace-this-with-a-long-random-secret" npm start
```

The server starts at:

```text
http://localhost:3000
```

The project intentionally does not include `dotenv`. A `.env` file is not
loaded automatically.

### Development mode

Development mode automatically restarts after JavaScript file changes:

```bash
JWT_SECRET="replace-this-with-a-long-random-secret" npm run dev
```

### Choose another port

```bash
PORT=4000 JWT_SECRET="replace-this-with-a-long-random-secret" npm start
```

### npm scripts

| Command | What it does |
| --- | --- |
| `npm start` | Runs `node index.js`. |
| `npm run dev` | Runs `node --watch index.js` and restarts on code changes. |
| `npm test` | Runs the REST integration test with Node's test runner. |

### JWT secret behavior

- Development can run without `JWT_SECRET`, but prints a warning and uses an
  intentionally predictable development secret.
- Production refuses to start without `JWT_SECRET`.

```bash
NODE_ENV=production JWT_SECRET="a-real-production-secret" npm start
```

### Before pushing to GitHub

The included `.gitignore` prevents `node_modules`, `.env` files, logs, and
coverage output from being committed.

Checklist:

1. Do not commit a real `JWT_SECRET` or an active JWT.
2. Commit both `package.json` and `package-lock.json`.
3. Run `npm test`.
4. Run `npm audit`.
5. Confirm that only source files and documentation are staged.

For a new Git repository:

```bash
git init
git add .
git commit -m "Add JWT role-based REST API"
git branch -M main
git remote add origin <your-github-repository-url>
git push -u origin main
```

## Available routes

| HTTP method | Route | Authentication | Allowed roles | Purpose |
| --- | --- | --- | --- | --- |
| `GET` | `/` | No | Everyone | Shows a small API description. |
| `POST` | `/api/auth/register` | No | Everyone | Validates and registers a new user. |
| `POST` | `/api/auth/login` | No | Everyone | Checks credentials and returns a JWT. |
| `GET` | `/api/home` | Bearer JWT | `admin`, `user` | Returns protected home-page JSON. |

Unknown routes return `404 ROUTE_NOT_FOUND`.

### HTTP methods used

- **GET** reads a resource and does not require a JSON request body.
- **POST** sends JSON to create a user or perform the login action.

No `PUT`, `PATCH`, or `DELETE` routes are implemented in this example.

## Role access rules

| Role | Register | Login | `GET /api/home` |
| --- | --- | --- | --- |
| `admin` | Allowed | Allowed | Allowed: `200 OK` |
| `user` | Allowed | Allowed | Allowed: `200 OK` |
| `operator` | Allowed | Allowed | Denied: `403 Forbidden` |

If registration does not include `role`, the server assigns `user`.

> Demo warning: public registration accepts `admin` only so every role can be
> tested easily. A real public-registration API must force a safe role such as
> `user`. Only an already-authorized administrator should be able to assign
> elevated roles.

## Complete request flowcharts

### Registration flow

```mermaid
sequenceDiagram
    participant C as Client
    participant R as POST /api/auth/register
    participant CT as Auth Controller
    participant S as Auth Service
    participant V as Joi Validation Schema
    participant P as Password Utility
    participant DB as In-Memory Store
    participant E as Error Middleware

    C->>R: name, email, password, role
    R->>CT: register(req, res, next)
    CT->>S: register(req.body)
    S->>V: registerSchema.validate(input)

    alt Invalid input or role
        V-->>S: throw AppError
        S-->>CT: rejected service call
        CT->>E: next(error)
        E-->>C: 400 VALIDATION_ERROR
    else Input is valid
        S->>DB: findByEmail(email)
        alt Email already exists
            DB-->>S: stored user
            S-->>CT: throw AppError
            CT->>E: next(error)
            E-->>C: 409 EMAIL_ALREADY_REGISTERED
        else New email
            DB-->>S: undefined
            S->>P: hashPassword(password)
            P-->>S: salt:hash
            S->>DB: add(user)
            DB-->>S: saved
            S-->>CT: public user without password
            CT-->>C: 201 Registration successful
        end
    end
```

### Login and JWT signing flow

```mermaid
sequenceDiagram
    participant C as Client
    participant R as POST /api/auth/login
    participant CT as Auth Controller
    participant S as Auth Service
    participant DB as In-Memory Store
    participant P as Password Utility
    participant J as JWT Utility
    participant E as Error Middleware

    C->>R: email and password
    R->>CT: login(req, res, next)
    CT->>S: login(req.body)
    S->>DB: findByEmail(email)
    DB-->>S: stored user or undefined

    opt User exists
        S->>P: passwordMatches(password, passwordHash)
        P-->>S: true or false
    end

    alt User missing or password is wrong
        S-->>CT: throw AppError
        CT->>E: next(error)
        E-->>C: 401 INVALID_CREDENTIALS
    else Password is correct
        S->>J: signToken(user)
        J->>J: jwt.sign(payload, secret, options)
        J-->>S: signed JWT
        S-->>CT: token and public user
        CT-->>C: 200 Login successful
    end
```

### Protected home route flow

The actual middleware order is:

```text
authenticateToken -> allowRoles("admin", "user") -> getHome
```

```mermaid
flowchart TD
    A["GET /api/home"] --> B{"Does the Authorization header exist?"}
    B -->|No| C["401 - TOKEN_REQUIRED"]
    B -->|Yes| D{"Does it use the Bearer format?"}
    D -->|No| E["401 - INVALID_AUTH_HEADER"]
    D -->|Yes| F["Verify token with jwt.verify"]
    F --> G{"Are signature, algorithm, and expiry valid?"}
    G -->|No| H["401 - INVALID_TOKEN or TOKEN_EXPIRED"]
    G -->|Yes| I["Load user from store"]
    I --> J{"Do subject and role match the current user?"}
    J -->|No| H
    J -->|Yes| K["Attach safe user fields to req.user"]
    K --> L{"What is the current role?"}
    L -->|Admin| M["200 - Protected home JSON"]
    L -->|User| M
    L -->|Operator| N["403 - FORBIDDEN"]
```

### Error flow

```mermaid
flowchart LR
    Request["Incoming request"] --> Route["Route, middleware, or controller"]
    Route -->|Success| Response["Success JSON"]
    Route -->|next error| Handler["errorHandler"]
    Missing["Unknown route"] --> NotFound["notFoundHandler"]
    NotFound --> Handler
    InvalidJSON["Malformed JSON"] --> Handler
    Handler --> ErrorJSON["JSON error with code and message"]
```

### End-to-end authentication lifecycle

```mermaid
flowchart LR
    Register["Register"] --> Hash["Salt and hash password"]
    Hash --> Store["Store user"]
    Store --> Login["Login"]
    Login --> Compare["Compare password hash"]
    Compare --> Sign["Create token with jwt.sign"]
    Sign --> Client["Client stores token"]
    Client --> Header["Send Authorization Bearer token"]
    Header --> Verify["Validate token with jwt.verify"]
    Verify --> Authenticate["Authenticated user"]
    Authenticate --> Authorize["Check role authorization"]
    Authorize --> Home["Protected home response"]
```

## How JWT works

### What is a JWT?

A JSON Web Token is a compact signed string with three dot-separated sections:

```text
header.payload.signature
```

1. **Header** identifies the token type and signing algorithm.
2. **Payload** contains claims such as user ID, email, role, issue time, and
   expiry time.
3. **Signature** lets the server detect any modification to the header or
   payload.

JWT payloads are readable. Signing is not encryption, so passwords, password
hashes, secrets, and private data must never be placed in a token.

### Token created by this project

Conceptually, the decoded token looks like:

```json
{
  "sub": "user-uuid",
  "email": "user@example.com",
  "role": "user",
  "iat": 1700000000,
  "exp": 1700003600
}
```

| Claim | Meaning |
| --- | --- |
| `sub` | Standard subject claim containing the user ID. |
| `email` | Used to reload the user from the store. |
| `role` | Role at the time the token was issued. |
| `iat` | Issued-at timestamp added by `jsonwebtoken`. |
| `exp` | Expiry timestamp; this project uses one hour. |

### `jwt.sign()`

`signToken(user)` calls:

```js
jwt.sign(
  { email: user.email, role: user.role },
  JWT_SECRET,
  {
    algorithm: 'HS256',
    subject: user.id,
    expiresIn: '1h',
  },
);
```

`jwt.sign()`:

1. Creates the header and payload.
2. Adds `sub`, `iat`, and `exp` claims.
3. Signs the data with `JWT_SECRET` and HS256.
4. Returns the token string sent to the client.

### `jwt.verify()`

`verifyToken(token)` calls:

```js
jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
```

`jwt.verify()`:

1. Parses the token.
2. Recalculates and checks its signature.
3. Allows only HS256.
4. Checks `exp` and `nbf` time claims.
5. Returns the decoded payload when valid.
6. Throws when the token is malformed, forged, expired, or not active.

The authentication middleware then performs additional application checks:

1. Finds the current user by the signed email.
2. Compares the stored user ID with `payload.sub`.
3. Compares the stored role with `payload.role`.
4. Adds only safe user fields to `req.user`.

### Authentication versus authorization

- **Authentication** asks: “Is this token valid, and which user owns it?”
- **Authorization** asks: “Is this authenticated user's role allowed here?”

The project deliberately separates these jobs:

- `authenticateToken` performs authentication.
- `allowRoles('admin', 'user')` performs authorization.

### Why status 401 and 403 are different

- `401 Unauthorized` means valid authentication is missing.
- `403 Forbidden` means authentication succeeded, but the role is not allowed.

That is why an invalid token receives `401` while a valid `operator` token
receives `403`.

## How passwords are protected

Registration never stores the plain password.

### Hashing

`hashPassword(password)`:

1. Creates a random 16-byte salt.
2. Runs `scrypt(password, salt, 64)`.
3. Stores the result as:

```text
salt:hash
```

The salt does not need to be secret. Its purpose is to ensure two users with
the same password still receive different hashes.

### Password comparison

`passwordMatches(password, storedPassword)`:

1. Reads the stored salt and hash.
2. Hashes the login password using the same salt.
3. Converts both hashes to buffers.
4. Uses `timingSafeEqual()` to compare them.

The API never returns either the plain password or its stored hash.

## How Joi validation works

This project uses `joi@17.13.9`. It is pinned to that exact release because
the project runs on Node.js 18; Joi 18 requires Node.js 20 or newer.

Joi makes validation **declarative**. Instead of writing a separate `if`
statement for every possible invalid value, the code defines the shape and
rules of an accepted object.

### Registration schema

The schema in [`src/utils/validation.js`](src/utils/validation.js) describes:

| Field | Joi rules | Result |
| --- | --- | --- |
| `name` | `string().trim().required()` | Must be text, cannot be empty, and surrounding spaces are removed. |
| `email` | `string().trim().lowercase().email().required()` | Must be an email and is normalized before storage. |
| `password` | `string().min(6).required()` | Must be text containing at least six characters. |
| `role` | `string().valid(...).default('user')` | Must be admin/user/operator; missing values become user. |

A shortened version looks like:

```js
const registerSchema = Joi.object({
  name: Joi.string().trim().required(),
  email: Joi.string().trim().lowercase().email().required(),
  password: Joi.string().min(6).required(),
  role: Joi.string()
    .trim()
    .lowercase()
    .valid('admin', 'user', 'operator')
    .default('user'),
}).required();
```

Custom `.messages()` rules keep the API's beginner-friendly responses, such
as:

```text
Password must be at least 6 characters long
```

### Login schema

The login schema accepts only:

```js
const loginSchema = Joi.object({
  email: Joi.string().trim().lowercase().required(),
  password: Joi.string().required(),
}).required();
```

Login does not need a role because the server loads the stored user and their
role after finding the normalized email.

### Shared `validate()` function

Both schemas use one wrapper:

```js
const { value, error } = schema.validate(input, {
  abortEarly: true,
  stripUnknown: true,
});
```

- `value` is the clean result containing trimmed/lowercase/defaulted fields.
- `error` contains Joi's validation failure when input is invalid.
- `abortEarly: true` returns one clear validation problem at a time.
- `stripUnknown: true` removes undeclared fields rather than storing them.

When Joi reports an error, the wrapper converts it into the same REST error
format used everywhere else:

```js
throw new AppError(
  error.details[0].message,
  400,
  'VALIDATION_ERROR',
);
```

### Validation flow

```mermaid
flowchart TD
    A["Incoming JSON body"] --> B["Choose registerSchema or loginSchema"]
    B --> C["Run schema.validate"]
    C --> D{"Did Joi return an error?"}
    D -->|Yes| E["Create AppError"]
    E --> F["400 - VALIDATION_ERROR"]
    D -->|No| G["Use the cleaned value"]
    G --> H["Continue authentication service"]
```

### Normalization example

This input:

```json
{
  "name": "  Demo User  ",
  "email": "  USER@EXAMPLE.COM  ",
  "password": "secret123",
  "role": " USER ",
  "unexpected": "removed"
}
```

becomes:

```json
{
  "name": "Demo User",
  "email": "user@example.com",
  "password": "secret123",
  "role": "user"
}
```

The password is then hashed before storage. It is never returned as plain text.

## API examples

POST request bodies and API responses use JSON. GET requests in this project
have no request body, and a browser CORS preflight can return an empty body.

### 1. Public API description

#### Request

```bash
curl http://localhost:3000/
```

#### Success: `200 OK`

```json
{
  "message": "JWT role-based REST API is running",
  "endpoints": {
    "register": "POST /api/auth/register",
    "login": "POST /api/auth/login",
    "home": "GET /api/home (admin and user only)"
  }
}
```

### 2. Register

#### Request

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Demo User","email":"user@example.com","password":"secret123","role":"user"}'
```

Allowed roles are `admin`, `user`, and `operator`. The role is optional and
defaults to `user`.

#### Success: `201 Created`

```json
{
  "message": "Registration successful",
  "user": {
    "id": "generated-uuid",
    "name": "Demo User",
    "email": "user@example.com",
    "role": "user"
  }
}
```

#### Invalid role: `400 Bad Request`

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Role must be admin, user, or operator"
  }
}
```

#### Duplicate email: `409 Conflict`

```json
{
  "error": {
    "code": "EMAIL_ALREADY_REGISTERED",
    "message": "Email is already registered"
  }
}
```

### 3. Login

#### Request

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"secret123"}'
```

#### Success: `200 OK`

```json
{
  "message": "Login successful",
  "token": "<signed-jwt-token>",
  "user": {
    "id": "generated-uuid",
    "name": "Demo User",
    "email": "user@example.com",
    "role": "user"
  }
}
```

#### Wrong credentials: `401 Unauthorized`

```json
{
  "error": {
    "code": "INVALID_CREDENTIALS",
    "message": "Invalid email or password"
  }
}
```

### 4. Access the protected home route

Copy the token returned by login.

#### Request

```bash
curl http://localhost:3000/api/home \
  -H "Authorization: Bearer <signed-jwt-token>"
```

#### Admin or user success: `200 OK`

```json
{
  "message": "Welcome to the home page, Demo User!",
  "user": {
    "id": "generated-uuid",
    "name": "Demo User",
    "email": "user@example.com",
    "role": "user"
  },
  "page": {
    "title": "Protected home page",
    "content": "Only admin and user roles can access this data."
  }
}
```

#### Operator response: `403 Forbidden`

```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "Role \"operator\" cannot access this route"
  }
}
```

#### Missing token: `401 Unauthorized`

```json
{
  "error": {
    "code": "TOKEN_REQUIRED",
    "message": "Bearer token is required"
  }
}
```

#### Expired token: `401 Unauthorized`

```json
{
  "error": {
    "code": "TOKEN_EXPIRED",
    "message": "Token has expired"
  }
}
```

### Complete example for an operator

Register:

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Demo Operator","email":"operator@example.com","password":"secret123","role":"operator"}'
```

Login:

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"operator@example.com","password":"secret123"}'
```

Calling `GET /api/home` with that valid token returns `403` because the user is
authenticated but the `operator` role is not authorized.

## Methods and functions

### Server and application

| File | Method | Purpose |
| --- | --- | --- |
| `index.js` | `app.listen(PORT, callback)` | Starts the HTTP server and reports startup errors. |
| `src/app.js` | `app.disable('x-powered-by')` | Removes the Express identification header. |
| `src/app.js` | `app.use(cors())` | Enables CORS headers. |
| `src/app.js` | `app.use(express.json(...))` | Parses JSON and limits request bodies to 10 KB. |
| `src/app.js` | `app.get('/')` | Returns the public API description. |
| `src/app.js` | `app.use(...)` | Mounts routers and final error middleware. |

### Routes

| File | Method | Purpose |
| --- | --- | --- |
| `auth.routes.js` | `router.post('/register', register)` | Connects registration requests to the register controller. |
| `auth.routes.js` | `router.post('/login', login)` | Connects login requests to the login controller. |
| `home.routes.js` | `router.get(...)` | Runs authentication, role authorization, then the home controller. |

### Controllers

| Function | Purpose |
| --- | --- |
| `register(req, res, next)` | Calls the registration service and returns `201`. |
| `login(req, res, next)` | Calls the login service and returns the JWT. |
| `getHome(req, res)` | Returns protected home data for `req.user`. |

### Services

| Function | Purpose |
| --- | --- |
| `publicUser(user)` | Removes the private password hash before returning user data. |
| `register(input)` | Validates input, checks duplicates, hashes the password, and stores the user. |
| `login(input)` | Validates credentials, checks the password, and signs a JWT. |
| `getHome(user)` | Creates protected dummy home-page JSON. |

### Authentication and authorization middleware

| Function | Purpose |
| --- | --- |
| `authenticateToken(req, res, next)` | Reads the Bearer token, calls `jwt.verify`, reloads the user, and assigns `req.user`. |
| `allowRoles(...allowedRoles)` | Creates reusable role middleware. |
| `authorizeRole(req, res, next)` | Returned middleware that permits or rejects the current role. |

### Error middleware

| Function | Purpose |
| --- | --- |
| `notFoundHandler(req, res, next)` | Converts unmatched routes into `404 ROUTE_NOT_FOUND`. |
| `errorHandler(error, req, res, next)` | Converts application and JSON errors into consistent responses. |

### User store

| Function | Purpose |
| --- | --- |
| `add(user)` | Adds a user when the email is unique and returns true/false. |
| `findByEmail(email)` | Finds the private stored user used by login/authentication. |
| `clear()` | Removes users; primarily used by tests. |

### Password utilities

| Function | Purpose |
| --- | --- |
| `hashPassword(password)` | Creates a random salt and a 64-byte scrypt hash. |
| `passwordMatches(password, storedPassword)` | Re-hashes and safely compares a login password. |

### JWT utilities

| Function | Purpose |
| --- | --- |
| `signToken(user)` | Calls `jwt.sign` with email, role, subject, HS256, and one-hour expiry. |
| `verifyToken(token)` | Calls `jwt.verify` and permits only HS256. |

### Validation and error utilities

| Function/class | Purpose |
| --- | --- |
| `AppError` | Extends Error with `statusCode` and `code`. |
| `registerSchema` | Joi schema for name, email, password, and role. |
| `loginSchema` | Joi schema for login email and password. |
| `validate(schema, input)` | Runs Joi, strips unknown fields, and converts failures to `AppError`. |
| `validateRegistrationInput(input)` | Returns the cleaned registration value. |
| `validateLoginInput(input)` | Returns the cleaned login value. |

### Test helpers

| Function | Purpose |
| --- | --- |
| `before()` | Clears users and starts a temporary test server. |
| `after()` | Closes the temporary server after the test. |
| `request(path, options)` | Sends a JSON HTTP request to the temporary test server. |
| `createSession(role)` | Registers and logs in a user for a given role. |

## Error handling

Every normal application error uses this shape:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Readable explanation"
  }
}
```

### Status and error-code reference

| HTTP status | Error code | When it happens |
| --- | --- | --- |
| `400` | `VALIDATION_ERROR` | Required data, email, password length, or role is invalid. |
| `400` | `INVALID_JSON` | The JSON request body is malformed. |
| `401` | `INVALID_CREDENTIALS` | Login email or password is wrong. |
| `401` | `TOKEN_REQUIRED` | A protected request has no Authorization header. |
| `401` | `INVALID_AUTH_HEADER` | The header is not exactly `Bearer <token>`. |
| `401` | `INVALID_TOKEN` | JWT signature, structure, payload, subject, or role is invalid. |
| `401` | `TOKEN_EXPIRED` | The JWT's one-hour lifetime has ended. |
| `401` | `UNAUTHENTICATED` | Defensive role middleware check finds no authenticated user. |
| `403` | `FORBIDDEN` | The authenticated role is not allowed. |
| `404` | `ROUTE_NOT_FOUND` | No route matches the HTTP method and URL. |
| `409` | `EMAIL_ALREADY_REGISTERED` | The normalized email already exists. |
| `413` | `PAYLOAD_TOO_LARGE` | A JSON request body is larger than 10 KB. |
| `500` | `INTERNAL_SERVER_ERROR` | An unexpected server failure occurs. |

Expected errors are created as `AppError` objects and passed to
`errorHandler` with Express's `next(error)` convention. Unexpected server
errors are logged, while the client receives only a safe generic message.

## Automated tests

Run:

```bash
npm test
```

The integration test starts the real Express app on a temporary local port and
checks:

- Admin registration and login
- User registration and login
- Operator registration and login
- Registration response omits the password hash
- Duplicate-email rejection
- Invalid role rejection
- Non-text role rejection
- Default `user` role
- Missing registration-field rejection
- Joi email-format validation
- Joi minimum-password validation
- Joi trimming and lowercase normalization
- Unknown-field removal
- Missing login-field rejection
- Wrong-password rejection
- Missing JWT rejection
- Malformed JWT rejection
- Malformed Authorization header rejection
- Expired JWT rejection
- Malformed JSON rejection
- Request bodies larger than 10 KB receive `413`
- Admin home access
- User home access
- Operator `403` response

Expected result:

```text
tests 1
pass 1
fail 0
```

## Security notes and limitations

This is intentionally a small educational project, not a complete production
identity system.

### Already demonstrated

- Passwords are salted and hashed with scrypt.
- Joi schemas validate and normalize authentication request bodies.
- Unknown request fields are removed before reaching storage.
- Hashes are compared with `timingSafeEqual`.
- Passwords and hashes are never returned.
- JWTs expire after one hour.
- JWT verification explicitly permits only HS256.
- Production requires `JWT_SECRET`.
- The stored user is reloaded after JWT verification.
- Authentication and role authorization are separate.
- JSON bodies are limited to 10 KB.
- Internal `500` error details are hidden.

### Add before production

- A persistent database
- Database-level unique email constraints
- Migrations and a user model
- Admin-only role assignment
- Stronger password rules
- Rate limiting for register and login
- Login lockouts or abuse detection
- Refresh-token rotation
- Logout and token revocation
- HTTPS/TLS
- Restricted CORS origins
- Security headers such as Helmet
- Request logging and monitoring
- Secret management
- Password reset and email verification
- Email ownership verification

Most importantly, remove public `admin` role selection before using this design
outside a demonstration.
