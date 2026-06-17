/**
 * Brand Validation Schemas
 * Joi validation schemas for brand endpoints
 */

const Joi = require('joi');

/**
 * Validation schema for get all brands
 */
const getAllBrandsSchema = Joi.object({
  query: Joi.object({
    include_unverified: Joi.string().valid('true', 'false').default('false'),
    sort_by: Joi.string().valid('name', 'product_count', 'popularity_score').default('name'),
    limit: Joi.number().integer().min(1).max(1000).default(100),
    page: Joi.number().integer().min(1).default(1),
  }),
});

/**
 * Validation schema for get brand by ID
 */
const getBrandByIdSchema = Joi.object({
  params: Joi.object({
    id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
      .messages({
        'string.pattern.base': 'Invalid brand ID format',
        'any.required': 'Brand ID is required',
      }),
  }),
});

/**
 * Validation schema for search brands
 */
const searchBrandsSchema = Joi.object({
  query: Joi.object({
    q: Joi.string().min(1).required()
      .messages({
        'string.min': 'Search term must be at least 1 character',
        'any.required': 'Search term is required',
      }),
    limit: Joi.number().integer().min(1).max(50).default(20),
  }),
});

/**
 * Validation schema for create brand
 */
const createBrandSchema = Joi.object({
  body: Joi.object({
    name: Joi.string().trim().min(1).max(100).required()
      .messages({
        'string.min': 'Brand name must be at least 1 character',
        'string.max': 'Brand name must not exceed 100 characters',
        'any.required': 'Brand name is required',
      }),
    normalized_name: Joi.string().lowercase().trim(),
    aliases: Joi.array().items(Joi.string().trim()).default([]),
    logo_url: Joi.string().uri().trim().allow('', null),
    website: Joi.string().uri().trim().allow('', null),
    country: Joi.string().trim().max(50).allow('', null),
    description: Joi.string().trim().max(500).allow('', null),
    is_verified: Joi.boolean().default(false),
    popularity_score: Joi.number().min(0).default(0),
  }),
});

/**
 * Validation schema for update brand
 */
const updateBrandSchema = Joi.object({
  params: Joi.object({
    id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
      .messages({
        'string.pattern.base': 'Invalid brand ID format',
        'any.required': 'Brand ID is required',
      }),
  }),
  body: Joi.object({
    name: Joi.string().trim().min(1).max(100),
    normalized_name: Joi.string().lowercase().trim(),
    aliases: Joi.array().items(Joi.string().trim()),
    logo_url: Joi.string().uri().trim().allow('', null),
    website: Joi.string().uri().trim().allow('', null),
    country: Joi.string().trim().max(50).allow('', null),
    description: Joi.string().trim().max(500).allow('', null),
    is_verified: Joi.boolean(),
    popularity_score: Joi.number().min(0),
    is_active: Joi.boolean(),
  }).min(1),
});

/**
 * Validation schema for delete brand
 */
const deleteBrandSchema = Joi.object({
  params: Joi.object({
    id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
      .messages({
        'string.pattern.base': 'Invalid brand ID format',
        'any.required': 'Brand ID is required',
      }),
  }),
});

/**
 * Validation schema for add alias
 */
const addAliasSchema = Joi.object({
  params: Joi.object({
    id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
      .messages({
        'string.pattern.base': 'Invalid brand ID format',
        'any.required': 'Brand ID is required',
      }),
  }),
  body: Joi.object({
    alias: Joi.string().trim().min(1).max(100).required()
      .messages({
        'string.min': 'Alias must be at least 1 character',
        'string.max': 'Alias must not exceed 100 characters',
        'any.required': 'Alias is required',
      }),
  }),
});

/**
 * Validation schema for get top brands
 */
const getTopBrandsSchema = Joi.object({
  query: Joi.object({
    sort_by: Joi.string().valid('product_count', 'popularity_score').default('product_count'),
    limit: Joi.number().integer().min(1).max(100).default(10),
  }),
});

/**
 * Validation schema for get brands by country
 */
const getBrandsByCountrySchema = Joi.object({
  params: Joi.object({
    country: Joi.string().trim().min(2).max(50).required()
      .messages({
        'string.min': 'Country must be at least 2 characters',
        'string.max': 'Country must not exceed 50 characters',
        'any.required': 'Country is required',
      }),
  }),
});

/**
 * Validation schema for merge brands
 */
const mergeBrandsSchema = Joi.object({
  body: Joi.object({
    source_brand_id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
      .messages({
        'string.pattern.base': 'Invalid source brand ID format',
        'any.required': 'Source brand ID is required',
      }),
    target_brand_id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
      .messages({
        'string.pattern.base': 'Invalid target brand ID format',
        'any.required': 'Target brand ID is required',
      }),
  }),
});

/**
 * Validation schema for normalize brand
 */
const normalizeBrandSchema = Joi.object({
  body: Joi.object({
    brand_name: Joi.string().trim().min(1).max(100).required()
      .messages({
        'string.min': 'Brand name must be at least 1 character',
        'string.max': 'Brand name must not exceed 100 characters',
        'any.required': 'Brand name is required',
      }),
    auto_learn: Joi.boolean().default(true),
  }),
});

/**
 * Validation schema for batch normalize
 */
const batchNormalizeSchema = Joi.object({
  body: Joi.object({
    brand_names: Joi.array().items(
      Joi.string().trim().min(1).max(100)
    ).min(1).max(100).required()
      .messages({
        'array.min': 'At least 1 brand name is required',
        'array.max': 'Maximum 100 brand names allowed',
        'any.required': 'Brand names array is required',
      }),
    auto_learn: Joi.boolean().default(true),
  }),
});

/**
 * Validation schema for learn from correction
 */
const learnFromCorrectionSchema = Joi.object({
  body: Joi.object({
    original_name: Joi.string().trim().min(1).max(100).required()
      .messages({
        'string.min': 'Original name must be at least 1 character',
        'string.max': 'Original name must not exceed 100 characters',
        'any.required': 'Original name is required',
      }),
    correct_brand_id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
      .messages({
        'string.pattern.base': 'Invalid brand ID format',
        'any.required': 'Correct brand ID is required',
      }),
  }),
});

/**
 * Validation schema for get brands needing review
 */
const getBrandsNeedingReviewSchema = Joi.object({
  query: Joi.object({
    limit: Joi.number().integer().min(1).max(200).default(50),
  }),
});

/**
 * Validation schema for suggest merges
 */
const suggestMergesSchema = Joi.object({
  query: Joi.object({
    limit: Joi.number().integer().min(1).max(100).default(20),
  }),
});

module.exports = {
  getAllBrandsSchema,
  getBrandByIdSchema,
  searchBrandsSchema,
  createBrandSchema,
  updateBrandSchema,
  deleteBrandSchema,
  addAliasSchema,
  getTopBrandsSchema,
  getBrandsByCountrySchema,
  mergeBrandsSchema,
  normalizeBrandSchema,
  batchNormalizeSchema,
  learnFromCorrectionSchema,
  getBrandsNeedingReviewSchema,
  suggestMergesSchema,
};
