/**
 * Search Routes
 * Routes for search and search history operations
 */

const express = require('express');
const router = express.Router();
const searchController = require('../../controllers/search.controller');
const { authenticate, optionalAuth } = require('../../middlewares/auth.middleware');
const { validate } = require('../../middlewares/validate.middleware');
const {
  globalSearchSchema,
  getSearchSuggestionsSchema,
  getUserSearchHistorySchema,
  clearUserSearchHistorySchema,
  getTrendingSearchesSchema,
} = require('../../validations/search.validation');

/**
 * @route   GET /api/v1/search
 * @desc    Global search across products
 * @access  Public (saves to history if authenticated)
 */
router.get(
  '/',
  optionalAuth,
  validate(globalSearchSchema),
  searchController.globalSearch.bind(searchController)
);

/**
 * @route   GET /api/v1/search/trending
 * @desc    Get trending searches
 * @access  Public
 */
router.get(
  '/trending',
  validate(getTrendingSearchesSchema),
  searchController.getTrendingSearches.bind(searchController)
);

/**
 * @route   GET /api/v1/search/suggestions
 * @desc    Get search suggestions based on user history
 * @access  Public (customized for authenticated/guests)
 */
router.get(
  '/suggestions',
  optionalAuth,
  validate(getSearchSuggestionsSchema),
  searchController.getSearchSuggestions.bind(searchController)
);

/**
 * @route   GET /api/v1/search/history
 * @desc    Get user's search history
 * @access  Private
 */
router.get(
  '/history',
  authenticate,
  validate(getUserSearchHistorySchema),
  searchController.getUserSearchHistory.bind(searchController)
);

/**
 * @route   DELETE /api/v1/search/history
 * @desc    Clear user's search history
 * @access  Private
 */
router.delete(
  '/history',
  authenticate,
  validate(clearUserSearchHistorySchema),
  searchController.clearUserSearchHistory.bind(searchController)
);

module.exports = router;
