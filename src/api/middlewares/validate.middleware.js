/**
 * Validation Middleware
 * Validates request data against Joi schemas
 */

const { ValidationError } = require('../../errors');
const { logger } = require('../../utils/logger');

/**
 * Validate request data against a Joi schema
 * @param {Object} schema - Joi validation schema
 * @param {String} source - Source of data to validate ('body', 'query', 'params')
 */
const validate = (schema, source = 'body') => {
  return (req, res, next) => {
    // If schema has nested structure (body, query, params), validate the whole request
    if (schema.describe && schema.describe().keys && 
        (schema.describe().keys.body || schema.describe().keys.query || schema.describe().keys.params)) {
      // Validate entire request with nested schema
      const { error, value } = schema.validate(req, {
        abortEarly: false,
        stripUnknown: true,
        allowUnknown: true, // Allow other request properties
      });

      if (error) {
        const details = error.details.reduce((acc, detail) => {
          acc[detail.path.join('.')] = detail.message;
          return acc;
        }, {});

        logger.warn('Validation failed:', { details });

        return next(new ValidationError('Validation failed', details));
      }

      // Replace validated parts of request
      if (value.body) req.body = value.body;
      if (value.query) req.query = value.query;
      if (value.params) req.params = value.params;
      
      return next();
    }

    // Otherwise, validate specific source (old behavior for auth schemas)
    const dataToValidate = req[source];

    const { error, value } = schema.validate(dataToValidate, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const details = error.details.reduce((acc, detail) => {
        acc[detail.path.join('.')] = detail.message;
        return acc;
      }, {});

      logger.warn('Validation failed:', { details, source });

      return next(new ValidationError('Validation failed', details));
    }

    // Replace request data with validated and sanitized value
    req[source] = value;
    next();
  };
};

module.exports = { validate };
