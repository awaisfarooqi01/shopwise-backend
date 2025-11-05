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
