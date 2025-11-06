/**
 * User Validation Schemas
 * Joi validation schemas for user profile endpoints
 */

const Joi = require('joi');

/**
 * Validation schema for updating user profile
 * PUT /users/profile
 */
const updateUserProfileSchema = Joi.object({
  body: Joi.object({
    name: Joi.string().trim().min(2).max(100).messages({
      'string.base': 'Name must be a string',
      'string.min': 'Name must be at least 2 characters',
      'string.max': 'Name cannot exceed 100 characters',
    }),
    email: Joi.string()
      .email()
      .lowercase()
      .trim()
      .messages({
        'string.email': 'Please provide a valid email address',
      }),
    phone: Joi.string()
      .pattern(/^(\+92|0)?[0-9]{10}$/)
      .messages({
        'string.pattern.base': 'Please provide a valid Pakistani phone number',
      }),
    language_preference: Joi.string()
      .valid('en', 'ur', 'ps')
      .messages({
        'any.only': 'Language preference must be one of: en, ur, ps',
      }),
  }).min(1).messages({
    'object.min': 'At least one field must be provided for update',
  }),
});

/**
 * Validation schema for updating user preferences
 * PUT /users/preferences
 */
const updateUserPreferencesSchema = Joi.object({
  body: Joi.object({
    preferences: Joi.object({
      categories_of_interest: Joi.array()
        .items(
          Joi.string().pattern(/^[0-9a-fA-F]{24}$/).messages({
            'string.pattern.base': 'Invalid category ID format',
          })
        )
        .messages({
          'array.base': 'Categories of interest must be an array',
        }),
      preferred_brands: Joi.array()
        .items(
          Joi.string().trim().min(1).max(50).messages({
            'string.min': 'Brand name cannot be empty',
            'string.max': 'Brand name cannot exceed 50 characters',
          })
        )
        .messages({
          'array.base': 'Preferred brands must be an array',
        }),
      notification_preferences: Joi.object({
        email: Joi.boolean().messages({
          'boolean.base': 'Email notification preference must be a boolean',
        }),
        push: Joi.boolean().messages({
          'boolean.base': 'Push notification preference must be a boolean',
        }),
        whatsapp: Joi.boolean().messages({
          'boolean.base': 'WhatsApp notification preference must be a boolean',
        }),
      }).messages({
        'object.base': 'Notification preferences must be an object',
      }),
      budget_range: Joi.object({
        min: Joi.number().min(0).messages({
          'number.base': 'Minimum budget must be a number',
          'number.min': 'Minimum budget cannot be negative',
        }),
        max: Joi.number().min(0).messages({
          'number.base': 'Maximum budget must be a number',
          'number.min': 'Maximum budget cannot be negative',
        }),
      })
        .custom((value, helpers) => {
          if (value.min && value.max && value.min > value.max) {
            return helpers.error('budget.range');
          }
          return value;
        })
        .messages({
          'budget.range': 'Minimum budget cannot be greater than maximum budget',
          'object.base': 'Budget range must be an object',
        }),
    })
      .required()
      .min(1)
      .messages({
        'any.required': 'Preferences object is required',
        'object.min': 'At least one preference field must be provided',
      }),
  }),
});

/**
 * Validation schema for getting user activity
 * GET /users/activity
 */
const getUserActivitySchema = Joi.object({
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1).messages({
      'number.base': 'Page must be a number',
      'number.min': 'Page must be at least 1',
    }),
    limit: Joi.number().integer().min(1).max(100).default(20).messages({
      'number.base': 'Limit must be a number',
      'number.min': 'Limit must be at least 1',
      'number.max': 'Limit cannot exceed 100',
    }),
  }),
});

/**
 * Validation schema for getting user profile
 * GET /users/profile
 */
const getUserProfileSchema = Joi.object({
  query: Joi.object({}), // No query params needed
});

/**
 * Validation schema for deactivating account
 * DELETE /users/account
 */
const deactivateAccountSchema = Joi.object({
  body: Joi.object({}), // No body params needed
});

/**
 * Validation schema for getting user stats
 * GET /users/stats
 */
const getUserStatsSchema = Joi.object({
  query: Joi.object({}), // No query params needed
});

module.exports = {
  updateUserProfileSchema,
  updateUserPreferencesSchema,
  getUserActivitySchema,
  getUserProfileSchema,
  deactivateAccountSchema,
  getUserStatsSchema,
};
