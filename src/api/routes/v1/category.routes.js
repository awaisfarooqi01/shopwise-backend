/**
 * Category Routes
 * API routes for category operations
 */

const express = require('express');
const categoryController = require('../../controllers/category.controller');
const productController = require('../../controllers/product.controller');
const { validate } = require('../../middlewares/validate.middleware');
const {
  getAllCategoriesSchema,
  getCategoryByIdSchema,
  getSubcategoriesSchema,
  getCategoryTreeSchema,
} = require('../../validations/category.validation');
const { getProductsByCategorySchema } = require('../../validations/product.validation');

const router = express.Router();

/**
 * @route   GET /api/v1/categories
 * @desc    Get all categories
 * @access  Public
 */
router.get(
  '/',
  validate(getAllCategoriesSchema),
  categoryController.getAllCategories.bind(categoryController)
);

/**
 * @route   GET /api/v1/categories/tree
 * @desc    Get category tree with statistics
 * @access  Public
 */
router.get(
  '/tree',
  validate(getCategoryTreeSchema),
  categoryController.getCategoryTree.bind(categoryController)
);

/**
 * @route   GET /api/v1/categories/:id
 * @desc    Get category by ID
 * @access  Public
 */
router.get(
  '/:id',
  validate(getCategoryByIdSchema),
  categoryController.getCategoryById.bind(categoryController)
);

/**
 * @route   GET /api/v1/categories/:categoryId/subcategories
 * @desc    Get subcategories of a category
 * @access  Public
 */
router.get(
  '/:categoryId/subcategories',
  validate(getSubcategoriesSchema),
  categoryController.getSubcategories.bind(categoryController)
);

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

module.exports = router;
