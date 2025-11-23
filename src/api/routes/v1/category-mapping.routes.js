/**
 * Category Mapping Routes
 * API routes for category mapping operations
 */

const express = require('express');
const categoryMappingController = require('../../controllers/category-mapping.controller');
const { validate } = require('../../middlewares/validate.middleware');
const { authenticate, authorize } = require('../../middlewares/auth.middleware');
const {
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
} = require('../../validations/category-mapping.validation');

const router = express.Router();

// ==================== Public Routes ====================

/**
 * @route   GET /api/v1/category-mappings
 * @desc    Get all category mappings
 * @access  Public
 */
router.get(
  '/',
  validate(getAllMappingsSchema),
  categoryMappingController.getAllMappings.bind(categoryMappingController)
);

/**
 * @route   GET /api/v1/category-mappings/statistics
 * @desc    Get mapping statistics
 * @access  Public
 */
router.get(
  '/statistics',
  categoryMappingController.getStatistics.bind(categoryMappingController)
);

/**
 * @route   GET /api/v1/category-mappings/platform/:platformId
 * @desc    Get mappings for a platform
 * @access  Public
 */
router.get(
  '/platform/:platformId',
  validate(getPlatformMappingsSchema),
  categoryMappingController.getPlatformMappings.bind(categoryMappingController)
);

/**
 * @route   GET /api/v1/category-mappings/:id
 * @desc    Get mapping by ID
 * @access  Public
 */
router.get(
  '/:id',
  validate(getMappingByIdSchema),
  categoryMappingController.getMappingById.bind(categoryMappingController)
);

/**
 * @route   POST /api/v1/category-mappings/map
 * @desc    Map a category
 * @access  Public
 */
router.post(
  '/map',
  validate(mapCategorySchema),
  categoryMappingController.mapCategory.bind(categoryMappingController)
);

/**
 * @route   POST /api/v1/category-mappings/map/batch
 * @desc    Batch map categories
 * @access  Public
 */
router.post(
  '/map/batch',
  validate(batchMapCategoriesSchema),
  categoryMappingController.batchMapCategories.bind(categoryMappingController)
);

// ==================== Admin Routes ====================

/**
 * @route   POST /api/v1/category-mappings
 * @desc    Create manual mapping
 * @access  Private (Admin only)
 */
router.post(
  '/',
  authenticate,
  authorize('admin'),
  validate(createMappingSchema),
  categoryMappingController.createMapping.bind(categoryMappingController)
);

/**
 * @route   PATCH /api/v1/category-mappings/:id
 * @desc    Update mapping
 * @access  Private (Admin only)
 */
router.patch(
  '/:id',
  authenticate,
  authorize('admin'),
  validate(updateMappingSchema),
  categoryMappingController.updateMapping.bind(categoryMappingController)
);

/**
 * @route   DELETE /api/v1/category-mappings/:id
 * @desc    Delete mapping
 * @access  Private (Admin only)
 */
router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  validate(deleteMappingSchema),
  categoryMappingController.deleteMapping.bind(categoryMappingController)
);

/**
 * @route   POST /api/v1/category-mappings/:id/verify
 * @desc    Verify mapping
 * @access  Private (Admin only)
 */
router.post(
  '/:id/verify',
  authenticate,
  authorize('admin'),
  validate(verifyMappingSchema),
  categoryMappingController.verifyMapping.bind(categoryMappingController)
);

/**
 * @route   GET /api/v1/category-mappings/unmapped/:platformId
 * @desc    Get unmapped categories for platform
 * @access  Private (Admin only)
 */
router.get(
  '/unmapped/:platformId',
  authenticate,
  authorize('admin'),
  validate(getUnmappedCategoriesSchema),
  categoryMappingController.getUnmappedCategories.bind(categoryMappingController)
);

/**
 * @route   GET /api/v1/category-mappings/review
 * @desc    Get mappings needing review
 * @access  Private (Admin only)
 */
router.get(
  '/review',
  authenticate,
  authorize('admin'),
  validate(getMappingsNeedingReviewSchema),
  categoryMappingController.getMappingsNeedingReview.bind(categoryMappingController)
);

/**
 * @route   POST /api/v1/category-mappings/learn
 * @desc    Learn from correction
 * @access  Private (Admin only)
 */
router.post(
  '/learn',
  authenticate,
  authorize('admin'),
  validate(learnFromCorrectionSchema),
  categoryMappingController.learnFromCorrection.bind(categoryMappingController)
);

module.exports = router;
