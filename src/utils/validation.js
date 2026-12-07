// Joi lets us describe request-body rules as readable validation schemas.
const Joi = require('joi');

// AppError converts a Joi validation failure into the API's normal 400 response.
const { AppError } = require('./app-error');

// Keep the original beginner-friendly messages returned by the REST API.
const REGISTER_REQUIRED_MESSAGE = 'Name, email, and password are required';
const LOGIN_REQUIRED_MESSAGE = 'Email and password are required';
const ROLE_MESSAGE = 'Role must be admin, user, or operator';

// Describe every field accepted by POST /api/auth/register.
const registerSchema = Joi.object({
  // name must be text; trim removes spaces before checking for an empty value.
  name: Joi.string().trim().required().messages({
    'any.required': REGISTER_REQUIRED_MESSAGE,
    'string.base': REGISTER_REQUIRED_MESSAGE,
    'string.empty': REGISTER_REQUIRED_MESSAGE,
  }),

  // email is trimmed, converted to lowercase, and checked as an email address.
  email: Joi.string().trim().lowercase().email().required().messages({
    'any.required': REGISTER_REQUIRED_MESSAGE,
    'string.base': REGISTER_REQUIRED_MESSAGE,
    'string.empty': REGISTER_REQUIRED_MESSAGE,
    'string.email': 'Enter a valid email address',
  }),

  // password must be text with at least six characters.
  password: Joi.string().min(6).required().messages({
    'any.required': REGISTER_REQUIRED_MESSAGE,
    'string.base': REGISTER_REQUIRED_MESSAGE,
    'string.empty': REGISTER_REQUIRED_MESSAGE,
    'string.min': 'Password must be at least 6 characters long',
  }),

  // role accepts three values and becomes user when the client omits it.
  role: Joi.string()
    .trim()
    .lowercase()
    .valid('admin', 'user', 'operator')
    .default('user')
    .messages({
      'any.only': ROLE_MESSAGE,
      'string.base': ROLE_MESSAGE,
      'string.empty': ROLE_MESSAGE,
    }),
})
  // The whole request body must be an object and must be present.
  .required()
  .messages({
    'any.required': REGISTER_REQUIRED_MESSAGE,
    'object.base': REGISTER_REQUIRED_MESSAGE,
  });

// Describe every field accepted by POST /api/auth/login.
const loginSchema = Joi.object({
  // Normalize email exactly as registration does before looking up the user.
  email: Joi.string().trim().lowercase().required().messages({
    'any.required': LOGIN_REQUIRED_MESSAGE,
    'string.base': LOGIN_REQUIRED_MESSAGE,
    'string.empty': LOGIN_REQUIRED_MESSAGE,
  }),

  // Preserve password characters because spaces can be part of a password.
  password: Joi.string().required().messages({
    'any.required': LOGIN_REQUIRED_MESSAGE,
    'string.base': LOGIN_REQUIRED_MESSAGE,
    'string.empty': LOGIN_REQUIRED_MESSAGE,
  }),
})
  // Reject a missing or non-object login body with the same clear message.
  .required()
  .messages({
    'any.required': LOGIN_REQUIRED_MESSAGE,
    'object.base': LOGIN_REQUIRED_MESSAGE,
  });

// Run any Joi schema and translate its result for the service layer.
function validate(schema, input) {
  // abortEarly keeps the existing API behavior of returning one error at a time.
  // stripUnknown removes fields that are not declared in the selected schema.
  const { value, error } = schema.validate(input, {
    abortEarly: true,
    stripUnknown: true,
  });

  // Joi provides detailed failures; this API exposes the first readable message.
  if (error) {
    throw new AppError(error.details[0].message, 400, 'VALIDATION_ERROR');
  }

  // value contains Joi's clean, normalized, and defaulted result.
  return value;
}

// Validate and clean a registration body with registerSchema.
function validateRegistrationInput(input) {
  return validate(registerSchema, input);
}

// Validate and clean a login body with loginSchema.
function validateLoginInput(input) {
  return validate(loginSchema, input);
}

// Export the same functions as before so the service layer needs no changes.
module.exports = { validateLoginInput, validateRegistrationInput };
