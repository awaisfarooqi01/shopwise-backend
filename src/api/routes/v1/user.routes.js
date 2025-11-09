/**
 * User Routes
 * Routes for user profile and preference management
 */

const express = require('express');
const router = express.Router();
const userController = require('../../controllers/user.controller');
const { authenticate } = require('../../middlewares/auth.middleware');
const { validate } = require('../../middlewares/validate.middleware');
const {
  updateUserProfileSchema,
  updateUserPreferencesSchema,
  getUserActivitySchema,
  getUserProfileSchema,
  deactivateAccountSchema,
  getUserStatsSchema,
} = require('../../validations/user.validation');

// All user routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/v1/users/profile
 * @desc    Get current user profile
 * @access  Private
 */
router.get(
  '/profile',
  validate(getUserProfileSchema),
  userController.getUserProfile.bind(userController)
);

/**
 * @route   PUT /api/v1/users/profile
 * @desc    Update user profile
 * @access  Private
 */
router.put(
  '/profile',
  validate(updateUserProfileSchema),
  userController.updateUserProfile.bind(userController)
);

/**
 * @route   PUT /api/v1/users/preferences
 * @desc    Update user preferences
 * @access  Private
 */
router.put(
  '/preferences',
  validate(updateUserPreferencesSchema),
  userController.updateUserPreferences.bind(userController)
);

/**
 * @route   GET /api/v1/users/activity
 * @desc    Get user activity history
 * @access  Private
 */
router.get(
  '/activity',
  validate(getUserActivitySchema),
  userController.getUserActivity.bind(userController)
);

/**
 * @route   GET /api/v1/users/stats
 * @desc    Get user statistics
 * @access  Private
 */
router.get(
  '/stats',
  validate(getUserStatsSchema),
  userController.getUserStats.bind(userController)
);

/**
 * @route   DELETE /api/v1/users/account
 * @desc    Deactivate user account
 * @access  Private
 */
router.delete(
  '/account',
  validate(deactivateAccountSchema),
  userController.deactivateAccount.bind(userController)
);

module.exports = router;
