/**
 * Product Validation Schemas
 * Joi validation schemas for product endpoints
 */

const Joi = require('joi');

/**
 * Validation schema for get products with filters
 */
const getProductsSchema = Joi.object({
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    category: Joi.string().pattern(/^[0-9a-fA-F]{24}$/),
    brand: Joi.string().trim().max(100),
    brand_id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/),
    min_price: Joi.number().min(0),
    max_price: Joi.number().min(0),
    platform: Joi.string().trim().max(100),
    sort_by: Joi.string().valid('price', 'average_rating', 'createdAt', 'review_count').default('createdAt'),
    order: Joi.string().valid('asc', 'desc').default('desc'),
    availability: Joi.string().valid('in_stock', 'out_of_stock', 'limited', 'pre_order'),
    condition: Joi.string().valid('new', 'used', 'refurbished'),
    rating_min: Joi.number().min(0).max(5),
  }).custom((value, helpers) => {
    // Validate that max_price is greater than min_price
    if (value.min_price && value.max_price && value.min_price > value.max_price) {
      return helpers.error('any.invalid', { message: 'min_price cannot be greater than max_price' });
    }
    return value;
  }),
});

/**
 * Validation schema for get product by ID
 */
const getProductByIdSchema = Joi.object({
  params: Joi.object({
    id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
      .messages({
        'string.pattern.base': 'Invalid product ID format',
        'any.required': 'Product ID is required',
      }),
  }),
});

/**
 * Validation schema for search products
 */
const searchProductsSchema = Joi.object({
  query: Joi.object({
    q: Joi.string().trim().min(1).max(200).required()
      .messages({
        'string.empty': 'Search query is required',
        'string.min': 'Search query must be at least 1 character',
        'any.required': 'Search query is required',
      }),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    category: Joi.string().trim().max(100),
    brand: Joi.string().trim().max(100),
    brand_id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/),
    platform: Joi.string().trim().max(100),
    min_price: Joi.number().min(0),
    max_price: Joi.number().min(0),
    availability: Joi.string().valid('in_stock', 'out_of_stock', 'limited', 'pre_order'),
    condition: Joi.string().valid('new', 'used', 'refurbished'),
    rating_min: Joi.number().min(0).max(5),
    sort_by: Joi.string().valid(
      'relevance',
      'price',
      'rating',
      'average_rating',
      'createdAt',
      'newest',
      'discount',
      'popularity'
    ).default('relevance'),
    order: Joi.string().valid('asc', 'desc').default('desc'),
  }).custom((value, helpers) => {
    // Validate that max_price is greater than min_price
    if (value.min_price && value.max_price && value.min_price > value.max_price) {
      return helpers.error('any.invalid', { message: 'min_price cannot be greater than max_price' });
    }
    return value;
  }),
});

/**
 * Validation schema for get similar products
 */
const getSimilarProductsSchema = Joi.object({
  params: Joi.object({
    id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
      .messages({
        'string.pattern.base': 'Invalid product ID format',
        'any.required': 'Product ID is required',
      }),
  }),
  query: Joi.object({
    limit: Joi.number().integer().min(1).max(50).default(10),
  }),
});

/**
 * Validation schema for get featured products
 */
const getFeaturedProductsSchema = Joi.object({
  query: Joi.object({
    limit: Joi.number().integer().min(1).max(50).default(10),
    category: Joi.string().pattern(/^[0-9a-fA-F]{24}$/),
  }),
});

/**
 * Validation schema for get trending products
 */
const getTrendingProductsSchema = Joi.object({
  query: Joi.object({
    period: Joi.string().valid('7d', '30d', '90d').default('7d'),
    limit: Joi.number().integer().min(1).max(50).default(20),
    category: Joi.string().pattern(/^[0-9a-fA-F]{24}$/),
  }),
});

/**
 * Validation schema for get best deals
 */
const getBestDealsSchema = Joi.object({
  query: Joi.object({
    limit: Joi.number().integer().min(1).max(50).default(20),
    category: Joi.string().pattern(/^[0-9a-fA-F]{24}$/),
    min_discount: Joi.number().min(0).max(100),
  }),
});

/**
 * Validation schema for get products by category
 */
const getProductsByCategorySchema = Joi.object({
  params: Joi.object({
    categoryId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
      .messages({
        'string.pattern.base': 'Invalid category ID format',
        'any.required': 'Category ID is required',
      }),
  }),
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    brand: Joi.string().trim().max(100),
    min_price: Joi.number().min(0),
    max_price: Joi.number().min(0),
    sort_by: Joi.string().valid('price', 'average_rating', 'createdAt').default('createdAt'),
    order: Joi.string().valid('asc', 'desc').default('desc'),
  }),
});

/**
 * Validation schema for get price history
 */
const getPriceHistorySchema = Joi.object({
  params: Joi.object({
    id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
      .messages({
        'string.pattern.base': 'Invalid product ID format',
        'any.required': 'Product ID is required',
      }),
  }),
  query: Joi.object({
    days: Joi.number().integer().min(1).max(365).default(30),
  }),
});

/**
 * Validation schema for get available filters
 */
const getAvailableFiltersSchema = Joi.object({
  query: Joi.object({
    category: Joi.string().pattern(/^[0-9a-fA-F]{24}$/)
      .messages({
        'string.pattern.base': 'Invalid category ID format',
      }),
  }),
});

/**
 * Validation schema for get all brands
 */
const getAllBrandsSchema = Joi.object({
  query: Joi.object({
    category: Joi.string().pattern(/^[0-9a-fA-F]{24}$/)
      .messages({
        'string.pattern.base': 'Invalid category ID format',
      }),
  }),
});

/**
 * Validation schema for compare products
 */
const compareProductsSchema = Joi.object({
  body: Joi.object({
    product_ids: Joi.array()
      .items(Joi.string().pattern(/^[0-9a-fA-F]{24}$/))
      .min(2)
      .max(5)
      .required()
      .messages({
        'array.base': 'product_ids must be an array',
        'array.min': 'At least 2 product IDs are required for comparison',
        'array.max': 'Maximum 5 products can be compared at once',
        'any.required': 'product_ids is required',
        'string.pattern.base': 'Invalid product ID format in array',
      }),
  }),
});

module.exports = {
  getProductsSchema,
  getProductByIdSchema,
  searchProductsSchema,
  getSimilarProductsSchema,
  getFeaturedProductsSchema,
  getTrendingProductsSchema,
  getBestDealsSchema,
  getProductsByCategorySchema,
  getPriceHistorySchema,
  getAvailableFiltersSchema,
  getAllBrandsSchema,
  compareProductsSchema,
};
