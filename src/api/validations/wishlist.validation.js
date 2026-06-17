/**
 * Wishlist Validation Schemas
 * Joi validation schemas for wishlist endpoints
 */

const Joi = require('joi');

const toggleWishlistSchema = Joi.object({
  product_id: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      'string.pattern.base': 'Please provide a valid product ID',
      'any.required': 'Product ID is required',
    }),
});

const getWishlistSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
});

const checkWishlistSchema = Joi.object({
  productId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      'string.pattern.base': 'Please provide a valid product ID',
    }),
});

module.exports = {
  toggleWishlistSchema,
  getWishlistSchema,
  checkWishlistSchema,
};
