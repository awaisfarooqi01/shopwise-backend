/**
 * Category Validation Schemas
 * Joi validation schemas for category endpoints
 */

const Joi = require('joi');

/**
 * Validation schema for get all categories
 */
const getAllCategoriesSchema = Joi.object({
  query: Joi.object({
    hierarchical: Joi.boolean().default(false),
    include_stats: Joi.boolean().default(false),
  }),
});

/**
 * Validation schema for get category by ID
 */
const getCategoryByIdSchema = Joi.object({
  params: Joi.object({
    id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
      .messages({
        'string.pattern.base': 'Invalid category ID format',
        'any.required': 'Category ID is required',
      }),
  }),
  query: Joi.object({
    include_stats: Joi.boolean().default(false),
  }),
});

/**
 * Validation schema for get subcategories
 */
const getSubcategoriesSchema = Joi.object({
  params: Joi.object({
    categoryId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
      .messages({
        'string.pattern.base': 'Invalid category ID format',
        'any.required': 'Category ID is required',
      }),
  }),
});

/**
 * Validation schema for get category tree
 */
const getCategoryTreeSchema = Joi.object({
  query: Joi.object({}),
});

module.exports = {
  getAllCategoriesSchema,
  getCategoryByIdSchema,
  getSubcategoriesSchema,
  getCategoryTreeSchema,
};
