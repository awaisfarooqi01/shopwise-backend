/**
 * Platform Validation Schemas
 * Joi validation schemas for platform endpoints
 */

const Joi = require('joi');

/**
 * Validation schema for getting all platforms
 * GET /platforms
 */
const getAllPlatformsSchema = Joi.object({
  query: Joi.object({
    is_active: Joi.string().valid('true', 'false').messages({
      'any.only': 'is_active must be "true" or "false"',
    }),
  }),
});

/**
 * Validation schema for getting platform by ID
 * GET /platforms/:id
 */
const getPlatformByIdSchema = Joi.object({
  params: Joi.object({
    id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required().messages({
      'string.pattern.base': 'Invalid platform ID format',
      'any.required': 'Platform ID is required',
    }),
  }),
});

/**
 * Validation schema for getting active platforms
 * GET /platforms/active
 */
const getActivePlatformsSchema = Joi.object({
  // No validation needed
});

/**
 * Validation schema for creating platform
 * POST /platforms
 */
const createPlatformSchema = Joi.object({
  body: Joi.object({
    name: Joi.string().trim().min(2).max(100).required().messages({
      'string.base': 'Platform name must be a string',
      'string.min': 'Platform name must be at least 2 characters',
      'string.max': 'Platform name cannot exceed 100 characters',
      'any.required': 'Platform name is required',
    }),
    domain: Joi.string().trim().min(3).max(255).required().messages({
      'string.base': 'Domain must be a string',
      'string.min': 'Domain must be at least 3 characters',
      'string.max': 'Domain cannot exceed 255 characters',
      'any.required': 'Domain is required',
    }),
    base_url: Joi.string().uri().trim().required().messages({
      'string.uri': 'Base URL must be a valid URL',
      'any.required': 'Base URL is required',
    }),
    logo_url: Joi.string().uri().trim().allow('').messages({
      'string.uri': 'Logo URL must be a valid URL',
    }),
    scraping_config: Joi.object({
      selectors: Joi.object().messages({
        'object.base': 'Selectors must be an object',
      }),
      rate_limit: Joi.number().integer().min(1).max(1000).messages({
        'number.min': 'Rate limit must be at least 1',
        'number.max': 'Rate limit cannot exceed 1000',
      }),
      last_scraped: Joi.date().messages({
        'date.base': 'Last scraped must be a valid date',
      }),
    }).messages({
      'object.base': 'Scraping config must be an object',
    }),
    is_active: Joi.boolean().messages({
      'boolean.base': 'is_active must be a boolean',
    }),
  }),
});

/**
 * Validation schema for updating platform
 * PUT /platforms/:id
 */
const updatePlatformSchema = Joi.object({
  params: Joi.object({
    id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required().messages({
      'string.pattern.base': 'Invalid platform ID format',
      'any.required': 'Platform ID is required',
    }),
  }),
  body: Joi.object({
    name: Joi.string().trim().min(2).max(100).messages({
      'string.base': 'Platform name must be a string',
      'string.min': 'Platform name must be at least 2 characters',
      'string.max': 'Platform name cannot exceed 100 characters',
    }),
    domain: Joi.string().trim().min(3).max(255).messages({
      'string.base': 'Domain must be a string',
      'string.min': 'Domain must be at least 3 characters',
      'string.max': 'Domain cannot exceed 255 characters',
    }),
    base_url: Joi.string().uri().trim().messages({
      'string.uri': 'Base URL must be a valid URL',
    }),
    logo_url: Joi.string().uri().trim().allow('').messages({
      'string.uri': 'Logo URL must be a valid URL',
    }),
    scraping_config: Joi.object({
      selectors: Joi.object().messages({
        'object.base': 'Selectors must be an object',
      }),
      rate_limit: Joi.number().integer().min(1).max(1000).messages({
        'number.min': 'Rate limit must be at least 1',
        'number.max': 'Rate limit cannot exceed 1000',
      }),
      last_scraped: Joi.date().messages({
        'date.base': 'Last scraped must be a valid date',
      }),
    }).messages({
      'object.base': 'Scraping config must be an object',
    }),
    is_active: Joi.boolean().messages({
      'boolean.base': 'is_active must be a boolean',
    }),
  }).min(1).messages({
    'object.min': 'At least one field must be provided for update',
  }),
});

/**
 * Validation schema for deleting platform
 * DELETE /platforms/:id
 */
const deletePlatformSchema = Joi.object({
  params: Joi.object({
    id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required().messages({
      'string.pattern.base': 'Invalid platform ID format',
      'any.required': 'Platform ID is required',
    }),
  }),
});

/**
 * Validation schema for getting platform products
 * GET /platforms/:id/products
 */
const getPlatformProductsSchema = Joi.object({
  params: Joi.object({
    id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required().messages({
      'string.pattern.base': 'Invalid platform ID format',
      'any.required': 'Platform ID is required',
    }),
  }),
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1).messages({
      'number.min': 'Page must be at least 1',
    }),
    limit: Joi.number().integer().min(1).max(100).default(20).messages({
      'number.min': 'Limit must be at least 1',
      'number.max': 'Limit cannot exceed 100',
    }),
    sortBy: Joi.string().valid('createdAt', 'price', 'name', 'average_rating').default('createdAt').messages({
      'any.only': 'Sort by must be one of: createdAt, price, name, average_rating',
    }),
    order: Joi.string().valid('asc', 'desc').default('desc').messages({
      'any.only': 'Order must be either asc or desc',
    }),
  }),
});

module.exports = {
  getAllPlatformsSchema,
  getPlatformByIdSchema,
  getActivePlatformsSchema,
  createPlatformSchema,
  updatePlatformSchema,
  deletePlatformSchema,
  getPlatformProductsSchema,
};
