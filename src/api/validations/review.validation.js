/**
 * Review Validation Schemas
 * Joi validation schemas for review endpoints
 */

const Joi = require('joi');

/**
 * Validation schema for getting product reviews
 * GET /products/:productId/reviews
 */
const getProductReviewsSchema = Joi.object({
  params: Joi.object({
    productId: Joi.string()
      .pattern(/^[0-9a-fA-F]{24}$/)
      .required()
      .messages({
        'string.pattern.base': 'Invalid product ID format',
        'any.required': 'Product ID is required',
      }),
  }),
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
    sort_by: Joi.string()
      .valid('date', 'rating', 'helpfulness', 'helpful')
      .default('date')
      .messages({
        'any.only': 'Sort by must be one of: date, rating, helpfulness, helpful',
      }),
    order: Joi.string().valid('asc', 'desc').default('desc').messages({
      'any.only': 'Order must be either asc or desc',
    }),
    rating: Joi.number().integer().min(0).max(5).optional().messages({
      'number.base': 'Rating must be a number',
      'number.min': 'Rating must be at least 0',
      'number.max': 'Rating cannot exceed 5',
    }),
    verified_only: Joi.boolean().default(false).messages({
      'boolean.base': 'Verified only must be a boolean',
    }),
    sentiment: Joi.string()
      .valid('positive', 'negative', 'neutral')
      .optional()
      .messages({
        'any.only': 'Sentiment must be one of: positive, negative, neutral',
      }),
  }),
});

/**
 * Validation schema for getting review by ID
 * GET /reviews/:id
 */
const getReviewByIdSchema = Joi.object({
  params: Joi.object({
    id: Joi.string()
      .pattern(/^[0-9a-fA-F]{24}$/)
      .required()
      .messages({
        'string.pattern.base': 'Invalid review ID format',
        'any.required': 'Review ID is required',
      }),
  }),
});

/**
 * Validation schema for getting sentiment analysis
 * GET /products/:productId/reviews/sentiment
 */
const getSentimentAnalysisSchema = Joi.object({
  params: Joi.object({
    productId: Joi.string()
      .pattern(/^[0-9a-fA-F]{24}$/)
      .required()
      .messages({
        'string.pattern.base': 'Invalid product ID format',
        'any.required': 'Product ID is required',
      }),
  }),
});

/**
 * Validation schema for getting review stats
 * GET /products/:productId/reviews/stats
 */
const getReviewStatsSchema = Joi.object({
  params: Joi.object({
    productId: Joi.string()
      .pattern(/^[0-9a-fA-F]{24}$/)
      .required()
      .messages({
        'string.pattern.base': 'Invalid product ID format',
        'any.required': 'Product ID is required',
      }),
  }),
});

/**
 * Validation schema for getting most helpful reviews
 * GET /products/:productId/reviews/helpful
 */
const getMostHelpfulReviewsSchema = Joi.object({
  params: Joi.object({
    productId: Joi.string()
      .pattern(/^[0-9a-fA-F]{24}$/)
      .required()
      .messages({
        'string.pattern.base': 'Invalid product ID format',
        'any.required': 'Product ID is required',
      }),
  }),
  query: Joi.object({
    limit: Joi.number().integer().min(1).max(20).default(5).messages({
      'number.base': 'Limit must be a number',
      'number.min': 'Limit must be at least 1',
      'number.max': 'Limit cannot exceed 20',
    }),
  }),
});

/**
 * Validation schema for marking review as helpful
 * POST /reviews/:id/helpful
 */
const markReviewAsHelpfulSchema = Joi.object({
  params: Joi.object({
    id: Joi.string()
      .pattern(/^[0-9a-fA-F]{24}$/)
      .required()
      .messages({
        'string.pattern.base': 'Invalid review ID format',
        'any.required': 'Review ID is required',
      }),
  }),
});

module.exports = {
  getProductReviewsSchema,
  getReviewByIdSchema,
  getSentimentAnalysisSchema,
  getReviewStatsSchema,
  getMostHelpfulReviewsSchema,
  markReviewAsHelpfulSchema,
};
