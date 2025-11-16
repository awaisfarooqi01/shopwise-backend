/**
 * Platform Routes
 * Routes for e-commerce platform management
 */

const express = require('express');
const router = express.Router();
const platformController = require('../../controllers/platform.controller');
const { authenticate } = require('../../middlewares/auth.middleware');
const { validate } = require('../../middlewares/validate.middleware');
const {
  getAllPlatformsSchema,
  getPlatformByIdSchema,
  getActivePlatformsSchema,
  createPlatformSchema,
  updatePlatformSchema,
  deletePlatformSchema,
  getPlatformProductsSchema,
} = require('../../validations/platform.validation');

/**
 * @route   GET /api/v1/platforms/active
 * @desc    Get active platforms
 * @access  Public
 */
router.get(
  '/active',
  validate(getActivePlatformsSchema),
  platformController.getActivePlatforms.bind(platformController)
);

/**
 * @route   GET /api/v1/platforms
 * @desc    Get all platforms
 * @access  Public
 */
router.get(
  '/',
  validate(getAllPlatformsSchema),
  platformController.getAllPlatforms.bind(platformController)
);

/**
 * @route   GET /api/v1/platforms/:id
 * @desc    Get platform by ID
 * @access  Public
 */
router.get(
  '/:id',
  validate(getPlatformByIdSchema),
  platformController.getPlatformById.bind(platformController)
);

/**
 * @route   GET /api/v1/platforms/:id/products
 * @desc    Get products from a specific platform
 * @access  Public
 */
router.get(
  '/:id/products',
  validate(getPlatformProductsSchema),
  platformController.getPlatformProducts.bind(platformController)
);

/**
 * @route   POST /api/v1/platforms
 * @desc    Create new platform
 * @access  Private (Admin only - TODO: Add admin middleware)
 */
router.post(
  '/',
  authenticate,
  validate(createPlatformSchema),
  platformController.createPlatform.bind(platformController)
);

/**
 * @route   PUT /api/v1/platforms/:id
 * @desc    Update platform
 * @access  Private (Admin only - TODO: Add admin middleware)
 */
router.put(
  '/:id',
  authenticate,
  validate(updatePlatformSchema),
  platformController.updatePlatform.bind(platformController)
);

/**
 * @route   DELETE /api/v1/platforms/:id
 * @desc    Delete platform
 * @access  Private (Admin only - TODO: Add admin middleware)
 */
router.delete(
  '/:id',
  authenticate,
  validate(deletePlatformSchema),
  platformController.deletePlatform.bind(platformController)
);

module.exports = router;
