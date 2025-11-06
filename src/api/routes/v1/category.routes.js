/**
 * Category Routes
 * API routes for category operations
 */

const express = require('express');
const productController = require('../../controllers/product.controller');
const { validate } = require('../../middlewares/validate.middleware');
const { getProductsByCategorySchema } = require('../../validations/product.validation');

const router = express.Router();

/**
 * @route   GET /api/v1/categories/:categoryId/products
 * @desc    Get products by category
 * @access  Public
 */
router.get(
  '/:categoryId/products',
  validate(getProductsByCategorySchema),
  productController.getProductsByCategory.bind(productController)
);

// TODO: Add more category routes
// GET /api/v1/categories - Get all categories
// GET /api/v1/categories/:id - Get category by ID
// GET /api/v1/categories/hierarchy - Get category hierarchy

module.exports = router;
