/**
 * Category Mapping Validation Schemas
 * Joi validation schemas for category mapping endpoints
 */

const Joi = require('joi');

/**
 * Validation schema for get all mappings
 */
const getAllMappingsSchema = Joi.object({
  query: Joi.object({
    platform_id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/),
    our_category_id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/),
    is_verified: Joi.string().valid('true', 'false'),
    mapping_type: Joi.string().valid('manual', 'automatic', 'ml'),
    limit: Joi.number().integer().min(1).max(200).default(100),
    page: Joi.number().integer().min(1).default(1),
  }),
});

/**
 * Validation schema for get mapping by ID
 */
const getMappingByIdSchema = Joi.object({
  params: Joi.object({
    id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
      .messages({
        'string.pattern.base': 'Invalid mapping ID format',
        'any.required': 'Mapping ID is required',
      }),
  }),
});

/**
 * Validation schema for create mapping
 */
const createMappingSchema = Joi.object({
  body: Joi.object({
    platform_id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
      .messages({
        'string.pattern.base': 'Invalid platform ID format',
        'any.required': 'Platform ID is required',
      }),
    platform_category: Joi.string().trim().min(1).max(200).required()
      .messages({
        'string.min': 'Platform category must be at least 1 character',
        'string.max': 'Platform category must not exceed 200 characters',
        'any.required': 'Platform category is required',
      }),
    platform_category_path: Joi.string().trim().max(500).allow('', null),
    our_category_id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
      .messages({
        'string.pattern.base': 'Invalid category ID format',
        'any.required': 'Our category ID is required',
      }),
    our_subcategory_id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).allow(null),
  }),
});

/**
 * Validation schema for update mapping
 */
const updateMappingSchema = Joi.object({
  params: Joi.object({
    id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
      .messages({
        'string.pattern.base': 'Invalid mapping ID format',
        'any.required': 'Mapping ID is required',
      }),
  }),
  body: Joi.object({
    platform_category: Joi.string().trim().min(1).max(200),
    platform_category_path: Joi.string().trim().max(500).allow('', null),
    our_category_id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/),
    our_subcategory_id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).allow(null),
    confidence: Joi.number().min(0).max(1),
    is_verified: Joi.boolean(),
  }).min(1),
});

/**
 * Validation schema for delete mapping
 */
const deleteMappingSchema = Joi.object({
  params: Joi.object({
    id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
      .messages({
        'string.pattern.base': 'Invalid mapping ID format',
        'any.required': 'Mapping ID is required',
      }),
  }),
});

/**
 * Validation schema for verify mapping
 */
const verifyMappingSchema = Joi.object({
  params: Joi.object({
    id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
      .messages({
        'string.pattern.base': 'Invalid mapping ID format',
        'any.required': 'Mapping ID is required',
      }),
  }),
});

/**
 * Validation schema for get platform mappings
 */
const getPlatformMappingsSchema = Joi.object({
  params: Joi.object({
    platformId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
      .messages({
        'string.pattern.base': 'Invalid platform ID format',
        'any.required': 'Platform ID is required',
      }),
  }),
});

/**
 * Validation schema for get unmapped categories
 */
const getUnmappedCategoriesSchema = Joi.object({
  params: Joi.object({
    platformId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
      .messages({
        'string.pattern.base': 'Invalid platform ID format',
        'any.required': 'Platform ID is required',
      }),
  }),
  query: Joi.object({
    min_usage: Joi.number().integer().min(1).default(1),
  }),
});

/**
 * Validation schema for get mappings needing review
 */
const getMappingsNeedingReviewSchema = Joi.object({
  query: Joi.object({
    max_confidence: Joi.number().min(0).max(1).default(0.7),
  }),
});

/**
 * Validation schema for map category
 */
const mapCategorySchema = Joi.object({
  body: Joi.object({
    platform_id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
      .messages({
        'string.pattern.base': 'Invalid platform ID format',
        'any.required': 'Platform ID is required',
      }),
    platform_category: Joi.string().trim().min(1).max(200).required()
      .messages({
        'string.min': 'Platform category must be at least 1 character',
        'string.max': 'Platform category must not exceed 200 characters',
        'any.required': 'Platform category is required',
      }),
    platform_category_path: Joi.string().trim().max(500).allow('', null),
    auto_create: Joi.boolean().default(true),
    min_confidence: Joi.number().min(0).max(1).default(0.7),
  }),
});

/**
 * Validation schema for batch map categories
 */
const batchMapCategoriesSchema = Joi.object({
  body: Joi.object({
    platform_id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
      .messages({
        'string.pattern.base': 'Invalid platform ID format',
        'any.required': 'Platform ID is required',
      }),
    categories: Joi.array().items(
      Joi.object({
        category: Joi.string().trim().min(1).max(200).required(),
        categoryPath: Joi.string().trim().max(500).allow('', null),
      })
    ).min(1).max(100).required()
      .messages({
        'array.min': 'At least 1 category is required',
        'array.max': 'Maximum 100 categories allowed',
        'any.required': 'Categories array is required',
      }),
    auto_create: Joi.boolean().default(true),
    min_confidence: Joi.number().min(0).max(1).default(0.7),
  }),
});

/**
 * Validation schema for learn from correction
 */
const learnFromCorrectionSchema = Joi.object({
  body: Joi.object({
    platform_id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
      .messages({
        'string.pattern.base': 'Invalid platform ID format',
        'any.required': 'Platform ID is required',
      }),
    platform_category: Joi.string().trim().min(1).max(200).required()
      .messages({
        'string.min': 'Platform category must be at least 1 character',
        'string.max': 'Platform category must not exceed 200 characters',
        'any.required': 'Platform category is required',
      }),
    correct_category_id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
      .messages({
        'string.pattern.base': 'Invalid category ID format',
        'any.required': 'Correct category ID is required',
      }),
    correct_subcategory_id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).allow(null),
  }),
});

module.exports = {
  getAllMappingsSchema,
  getMappingByIdSchema,
  createMappingSchema,
  updateMappingSchema,
  deleteMappingSchema,
  verifyMappingSchema,
  getPlatformMappingsSchema,
  getUnmappedCategoriesSchema,
  getMappingsNeedingReviewSchema,
  mapCategorySchema,
  batchMapCategoriesSchema,
  learnFromCorrectionSchema,
};
