/**
 * Product Routes
 * API routes for product operations
 */

const express = require('express');
const productController = require('../../controllers/product.controller');
const reviewController = require('../../controllers/review.controller');
const { validate } = require('../../middlewares/validate.middleware');
const {
  getProductsSchema,
  getProductByIdSchema,
  searchProductsSchema,
  getSimilarProductsSchema,
  getFeaturedProductsSchema,
  getTrendingProductsSchema,
  getBestDealsSchema,
  getPriceHistorySchema,
  getAvailableFiltersSchema,
  getAllBrandsSchema,
  compareProductsSchema,
} = require('../../validations/product.validation');
const {
  getProductReviewsSchema,
  getSentimentAnalysisSchema,
  getReviewStatsSchema,
  getMostHelpfulReviewsSchema,
} = require('../../validations/review.validation');

const router = express.Router();

/**
 * @route   GET /api/v1/products/search
 * @desc    Search products
 * @access  Public
 */
router.get(
  '/search',
  validate(searchProductsSchema),
  productController.searchProducts.bind(productController)
);

/**
 * @route   GET /api/v1/products/featured
 * @desc    Get featured products
 * @access  Public
 */
router.get(
  '/featured',
  validate(getFeaturedProductsSchema),
  productController.getFeaturedProducts.bind(productController)
);

/**
 * @route   GET /api/v1/products/trending
 * @desc    Get trending products
 * @access  Public
 */
router.get(
  '/trending',
  validate(getTrendingProductsSchema),
  productController.getTrendingProducts.bind(productController)
);

/**
 * @route   GET /api/v1/products/deals
 * @desc    Get best deals
 * @access  Public
 */
router.get(
  '/deals',
  validate(getBestDealsSchema),
  productController.getBestDeals.bind(productController)
);

/**
 * @route   GET /api/v1/products/filters
 * @desc    Get available filter options
 * @access  Public
 */
router.get(
  '/filters',
  validate(getAvailableFiltersSchema),
  productController.getAvailableFilters.bind(productController)
);

/**
 * @route   GET /api/v1/products/brands
 * @desc    Get all brands
 * @access  Public
 */
router.get(
  '/brands',
  validate(getAllBrandsSchema),
  productController.getAllBrands.bind(productController)
);

/**
 * @route   POST /api/v1/products/compare
 * @desc    Compare multiple products
 * @access  Public
 */
router.post(
  '/compare',
  validate(compareProductsSchema),
  productController.compareProducts.bind(productController)
);

/**
 * @route   GET /api/v1/products/:id/similar
 * @desc    Get similar products
 * @access  Public
 */
router.get(
  '/:id/similar',
  validate(getSimilarProductsSchema),
  productController.getSimilarProducts.bind(productController)
);

/**
 * @route   GET /api/v1/products/:id/price-history
 * @desc    Get product price history
 * @access  Public
 */
router.get(
  '/:id/price-history',
  validate(getPriceHistorySchema),
  productController.getProductPriceHistory.bind(productController)
);

/**
 * @route   GET /api/v1/products/:id/reviews/sentiment
 * @desc    Get sentiment analysis for product reviews
 * @access  Public
 */
router.get(
  '/:productId/reviews/sentiment',
  validate(getSentimentAnalysisSchema),
  reviewController.getProductSentimentAnalysis.bind(reviewController)
);

/**
 * @route   GET /api/v1/products/:id/reviews/stats
 * @desc    Get review statistics for a product
 * @access  Public
 */
router.get(
  '/:productId/reviews/stats',
  validate(getReviewStatsSchema),
  reviewController.getReviewStats.bind(reviewController)
);

/**
 * @route   GET /api/v1/products/:id/reviews/helpful
 * @desc    Get most helpful reviews for a product
 * @access  Public
 */
router.get(
  '/:productId/reviews/helpful',
  validate(getMostHelpfulReviewsSchema),
  reviewController.getMostHelpfulReviews.bind(reviewController)
);

/**
 * @route   GET /api/v1/products/:id/reviews
 * @desc    Get all reviews for a product
 * @access  Public
 */
router.get(
  '/:productId/reviews',
  validate(getProductReviewsSchema),
  reviewController.getProductReviews.bind(reviewController)
);

/**
 * @route   GET /api/v1/products/:id
 * @desc    Get product by ID
 * @access  Public
 */
router.get(
  '/:id',
  validate(getProductByIdSchema),
  productController.getProductById.bind(productController)
);

/**
 * @route   GET /api/v1/products
 * @desc    Get all products with filters
 * @access  Public
 */
router.get(
  '/',
  validate(getProductsSchema),
  productController.getAllProducts.bind(productController)
);

module.exports = router;
