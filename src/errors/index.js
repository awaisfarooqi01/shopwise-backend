/**
 * Custom Error Classes
 * Centralized error definitions for the application
 * 
 * This file exports all custom error classes from custom-errors.js
 * and maintains backward compatibility with legacy error names
 */

const {
  AppError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  TooManyRequestsError,
  InternalServerError,
  BadRequestError,
} = require('./custom-errors');

// Export all errors
module.exports = {
  // New standardized error classes
  AppError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  TooManyRequestsError,
  InternalServerError,
  BadRequestError,
  
  // Backward compatibility aliases
  APIError: AppError,
  UnauthorizedError: AuthenticationError, // Alias for backward compatibility
  ForbiddenError: AuthorizationError,     // Alias for backward compatibility
};
