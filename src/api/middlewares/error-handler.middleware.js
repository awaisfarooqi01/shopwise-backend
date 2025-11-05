const { logger } = require('../../utils/logger');
const { APIError, ValidationError } = require('../../errors');
const { ERROR_CODES, getErrorCode } = require('../../constants/error-codes');

const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;
  error.statusCode = err.statusCode || 500;
  error.code = err.code || getErrorCode(err.name);

  // Log error
  if (err.isOperational !== false) {
    logger.error('Operational Error:', {
      message: err.message,
      stack: err.stack,
      statusCode: error.statusCode,
      code: error.code,
      path: req.path,
      method: req.method,
    });
  } else {
    logger.error('Unhandled Error:', {
      message: err.message,
      stack: err.stack,
      path: req.path,
      method: req.method,
    });
  }

  // Mongoose bad ObjectId
  if (err.name === 'CastError') {
    error.message = 'Resource not found';
    error.statusCode = 404;
    error.code = ERROR_CODES.INVALID_OBJECT_ID;
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern)[0];
    error.message = `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`;
    error.statusCode = 409;
    error.code = ERROR_CODES.DUPLICATE_ENTRY;
    
    // Add field-specific error codes
    if (field === 'email') {
      error.code = ERROR_CODES.EMAIL_ALREADY_EXISTS;
    } else if (field === 'phone') {
      error.code = ERROR_CODES.PHONE_ALREADY_EXISTS;
    }
  }

  // Mongoose validation error
  if (err.name === 'ValidationError' && !err.details) {
    const messages = Object.values(err.errors).map((val) => val.message);
    error.message = messages.join(', ');
    error.statusCode = 400;
    error.code = ERROR_CODES.VALIDATION_ERROR;
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    error.message = 'Invalid token';
    error.statusCode = 401;
    error.code = ERROR_CODES.INVALID_TOKEN;
  }

  if (err.name === 'TokenExpiredError') {
    error.message = 'Token expired';
    error.statusCode = 401;
    error.code = ERROR_CODES.TOKEN_EXPIRED;
  }

  // Build unified error response
  const response = {
    success: false,
    message: error.message || 'Internal Server Error',
    error: {
      code: error.code,
      type: err.name || 'Error',
    },
  };

  // Add validation details if present
  if (err instanceof ValidationError && err.details && Object.keys(err.details).length > 0) {
    response.error.details = err.details;
  }

  // Add stack trace in development
  if (process.env.NODE_ENV === 'development') {
    response.error.stack = err.stack;
    response.error.statusCode = error.statusCode;
  }

  res.status(error.statusCode).json(response);
};

module.exports = errorHandler;
