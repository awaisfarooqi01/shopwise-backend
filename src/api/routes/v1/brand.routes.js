/**
 * Brand Routes
 * API routes for brand operations
 */

const express = require('express');
const brandController = require('../../controllers/brand.controller');
const { validate } = require('../../middlewares/validate.middleware');
const { authenticate, authorize } = require('../../middlewares/auth.middleware');
const {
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
} = require('../../validations/brand.validation');

const router = express.Router();

// ==================== Public Routes ====================

/**
 * @route   GET /api/v1/brands
 * @desc    Get all brands
 * @access  Public
 */
router.get(
  '/',
  validate(getAllBrandsSchema),
  brandController.getAllBrands.bind(brandController)
);

/**
 * @route   GET /api/v1/brands/search
 * @desc    Search brands
 * @access  Public
 */
router.get(
  '/search',
  validate(searchBrandsSchema),
  brandController.searchBrands.bind(brandController)
);

/**
 * @route   GET /api/v1/brands/top
 * @desc    Get top brands
 * @access  Public
 */
router.get(
  '/top',
  validate(getTopBrandsSchema),
  brandController.getTopBrands.bind(brandController)
);

/**
 * @route   GET /api/v1/brands/statistics
 * @desc    Get brand statistics
 * @access  Public
 */
router.get(
  '/statistics',
  brandController.getStatistics.bind(brandController)
);

/**
 * @route   GET /api/v1/brands/normalization/statistics
 * @desc    Get normalization statistics
 * @access  Public
 */
router.get(
  '/normalization/statistics',
  brandController.getNormalizationStatistics.bind(brandController)
);

/**
 * @route   GET /api/v1/brands/country/:country
 * @desc    Get brands by country
 * @access  Public
 */
router.get(
  '/country/:country',
  validate(getBrandsByCountrySchema),
  brandController.getBrandsByCountry.bind(brandController)
);

/**
 * @route   GET /api/v1/brands/:id
 * @desc    Get brand by ID
 * @access  Public
 */
router.get(
  '/:id',
  validate(getBrandByIdSchema),
  brandController.getBrandById.bind(brandController)
);

// ==================== Brand Normalization Routes (Public) ====================

/**
 * @route   POST /api/v1/brands/normalize
 * @desc    Normalize brand name
 * @access  Public
 */
router.post(
  '/normalize',
  validate(normalizeBrandSchema),
  brandController.normalizeBrand.bind(brandController)
);

/**
 * @route   POST /api/v1/brands/normalize/batch
 * @desc    Batch normalize brands
 * @access  Public
 */
router.post(
  '/normalize/batch',
  validate(batchNormalizeSchema),
  brandController.batchNormalize.bind(brandController)
);

/**
 * @route   POST /api/v1/brands/auto-create
 * @desc    Auto-create brand (for scrapers)
 * @access  Public (for scraper use)
 */
router.post(
  '/auto-create',
  brandController.autoCreateBrand.bind(brandController)
);

// ==================== Admin Routes ====================

/**
 * @route   POST /api/v1/brands
 * @desc    Create a new brand
 * @access  Private (Admin only)
 */
router.post(
  '/',
  authenticate,
  authorize('admin'),
  validate(createBrandSchema),
  brandController.createBrand.bind(brandController)
);

/**
 * @route   PATCH /api/v1/brands/:id
 * @desc    Update a brand
 * @access  Private (Admin only)
 */
router.patch(
  '/:id',
  authenticate,
  authorize('admin'),
  validate(updateBrandSchema),
  brandController.updateBrand.bind(brandController)
);

/**
 * @route   DELETE /api/v1/brands/:id
 * @desc    Delete a brand
 * @access  Private (Admin only)
 */
router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  validate(deleteBrandSchema),
  brandController.deleteBrand.bind(brandController)
);

/**
 * @route   POST /api/v1/brands/:id/aliases
 * @desc    Add alias to brand
 * @access  Private (Admin only)
 */
router.post(
  '/:id/aliases',
  authenticate,
  authorize('admin'),
  validate(addAliasSchema),
  brandController.addAlias.bind(brandController)
);

/**
 * @route   POST /api/v1/brands/merge
 * @desc    Merge brands
 * @access  Private (Admin only)
 */
router.post(
  '/merge',
  authenticate,
  authorize('admin'),
  validate(mergeBrandsSchema),
  brandController.mergeBrands.bind(brandController)
);

/**
 * @route   POST /api/v1/brands/learn
 * @desc    Learn from manual correction
 * @access  Private (Admin only)
 */
router.post(
  '/learn',
  authenticate,
  authorize('admin'),
  validate(learnFromCorrectionSchema),
  brandController.learnFromCorrection.bind(brandController)
);

/**
 * @route   GET /api/v1/brands/review
 * @desc    Get brands needing review
 * @access  Private (Admin only)
 */
router.get(
  '/review',
  authenticate,
  authorize('admin'),
  validate(getBrandsNeedingReviewSchema),
  brandController.getBrandsNeedingReview.bind(brandController)
);

/**
 * @route   GET /api/v1/brands/suggest-merges
 * @desc    Get brand merge suggestions
 * @access  Private (Admin only)
 */
router.get(
  '/suggest-merges',
  authenticate,
  authorize('admin'),
  validate(suggestMergesSchema),
  brandController.suggestMerges.bind(brandController)
);

module.exports = router;
