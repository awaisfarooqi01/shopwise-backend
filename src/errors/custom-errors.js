/**
 * Custom Error Classes
 * Centralized error definitions for the application
 */

const { ERROR_CODES } = require('../constants/error-codes');

class AppError extends Error {
  constructor(message, statusCode, code = null) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true;
    this.code = code;

    Error.captureStackTrace(this, this.constructor);
  }
}

class ValidationError extends AppError {
  constructor(message, details = {}, code = ERROR_CODES.VALIDATION_ERROR) {
    super(message, 400, code);
    this.name = 'ValidationError';
    this.details = details;
  }
}

class AuthenticationError extends AppError {
  constructor(message = 'Authentication failed', code = ERROR_CODES.AUTHENTICATION_FAILED) {
    super(message, 401, code);
    this.name = 'AuthenticationError';
  }
}

class AuthorizationError extends AppError {
  constructor(message = 'You do not have permission to perform this action', code = ERROR_CODES.AUTHORIZATION_FAILED) {
    super(message, 403, code);
    this.name = 'AuthorizationError';
  }
}

class NotFoundError extends AppError {
  constructor(message = 'Resource not found', code = ERROR_CODES.RESOURCE_NOT_FOUND) {
    super(message, 404, code);
    this.name = 'NotFoundError';
  }
}

class ConflictError extends AppError {
  constructor(message = 'Resource already exists', code = ERROR_CODES.RESOURCE_ALREADY_EXISTS) {
    super(message, 409, code);
    this.name = 'ConflictError';
  }
}

class TooManyRequestsError extends AppError {
  constructor(message = 'Too many requests, please try again later', code = ERROR_CODES.TOO_MANY_REQUESTS) {
    super(message, 429, code);
    this.name = 'TooManyRequestsError';
  }
}

class InternalServerError extends AppError {
  constructor(message = 'Internal server error', code = ERROR_CODES.INTERNAL_SERVER_ERROR) {
    super(message, 500, code);
    this.name = 'InternalServerError';
  }
}

class BadRequestError extends AppError {
  constructor(message = 'Bad request', code = ERROR_CODES.INVALID_INPUT) {
    super(message, 400, code);
    this.name = 'BadRequestError';
  }
}

class DatabaseError extends AppError {
  constructor(message = 'Database operation failed', code = ERROR_CODES.DATABASE_ERROR) {
    super(message, 500, code);
    this.name = 'DatabaseError';
  }
}

module.exports = {
  AppError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  TooManyRequestsError,
  InternalServerError,
  BadRequestError,
  DatabaseError,
};
