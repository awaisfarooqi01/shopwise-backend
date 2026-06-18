/**
 * Search Validation Schemas
 * Joi validation schemas for search endpoints
 */

const Joi = require('joi');

/**
 * Validation schema for global search
 * GET /search
 */
const globalSearchSchema = Joi.object({
  query: Joi.object({
    q: Joi.string().min(2).max(200).messages({
      'string.min': 'Search query must be at least 2 characters',
      'string.max': 'Search query cannot exceed 200 characters',
    }),
    query: Joi.string().min(2).max(200).messages({
      'string.min': 'Search query must be at least 2 characters',
      'string.max': 'Search query cannot exceed 200 characters',
    }),
    category: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).messages({
      'string.pattern.base': 'Invalid category ID format',
    }),
    brand: Joi.string().max(50).messages({
      'string.max': 'Brand name cannot exceed 50 characters',
    }),
    min_price: Joi.number().min(0).messages({
      'number.min': 'Minimum price cannot be negative',
    }),
    max_price: Joi.number().min(0).messages({
      'number.min': 'Maximum price cannot be negative',
    }),
    page: Joi.number().integer().min(1).default(1).messages({
      'number.min': 'Page must be at least 1',
    }),
    limit: Joi.number().integer().min(1).max(100).default(20).messages({
      'number.min': 'Limit must be at least 1',
      'number.max': 'Limit cannot exceed 100',
    }),
    semantic: Joi.any().optional().messages({
      'any.only': 'Semantic search parameter is optional',
    }),
  }).or('q', 'query').messages({
    'object.missing': 'Search query is required',
  }),
});

/**
 * Validation schema for search suggestions
 * GET /search/suggestions
 */
const getSearchSuggestionsSchema = Joi.object({
  query: Joi.object({
    q: Joi.string().max(200).allow('').messages({
      'string.max': 'Query cannot exceed 200 characters',
    }),
    query: Joi.string().max(200).allow('').messages({
      'string.max': 'Query cannot exceed 200 characters',
    }),
  }),
});

/**
 * Validation schema for user search history
 * GET /search/history
 */
const getUserSearchHistorySchema = Joi.object({
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1).messages({
      'number.min': 'Page must be at least 1',
    }),
    limit: Joi.number().integer().min(1).max(100).default(20).messages({
      'number.min': 'Limit must be at least 1',
      'number.max': 'Limit cannot exceed 100',
    }),
  }),
});

/**
 * Validation schema for clearing search history
 * DELETE /search/history
 */
const clearUserSearchHistorySchema = Joi.object({
  // No query params needed
});

/**
 * Validation schema for trending searches
 * GET /search/trending
 */
const getTrendingSearchesSchema = Joi.object({
  query: Joi.object({
    limit: Joi.number().integer().min(1).max(50).default(10).messages({
      'number.min': 'Limit must be at least 1',
      'number.max': 'Limit cannot exceed 50',
    }),
    days: Joi.number().integer().min(1).max(30).default(7).messages({
      'number.min': 'Days must be at least 1',
      'number.max': 'Days cannot exceed 30',
    }),
  }),
});

module.exports = {
  globalSearchSchema,
  getSearchSuggestionsSchema,
  getUserSearchHistorySchema,
  clearUserSearchHistorySchema,
  getTrendingSearchesSchema,
};
