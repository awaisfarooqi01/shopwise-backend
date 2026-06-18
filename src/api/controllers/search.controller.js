/**
 * Search Controller
 * Handles HTTP requests for search operations
 */

const SearchService = require('../../services/search/search.service');
const { successResponse } = require('../../utils/response');
const { logger } = require('../../utils/logger');

class SearchController {
  constructor() {
    this.searchService = new SearchService();
  }

  /**
   * Global search across products
   * GET /api/v1/search
   */
  async globalSearch(req, res, next) {
    try {
      const searchParams = {
        query: req.query.q || req.query.query,
        category: req.query.category,
        brand: req.query.brand,
        min_price: req.query.min_price,
        max_price: req.query.max_price,
        page: req.query.page,
        limit: req.query.limit,
        semantic: req.query.semantic,
      };

      // Get user ID if authenticated (optional)
      const userId = req.user?.id || req.user?._id;

      const results = await this.searchService.globalSearch(searchParams, userId);

      logger.info(`Search performed: "${searchParams.query}" - ${results.pagination.total} results`);

      return successResponse(
        res,
        results,
        'Search completed successfully',
        200
      );
    } catch (error) {
      logger.error('Error in globalSearch controller:', error);
      next(error);
    }
  }

  /**
   * Get search suggestions
   * GET /api/v1/search/suggestions
   */
  async getSearchSuggestions(req, res, next) {
    try {
      const userId = req.user?.id || req.user?._id || null;
      const query = req.query.q || req.query.query || '';

      const suggestions = await this.searchService.getSearchSuggestions(userId, query);

      logger.info(`Search suggestions retrieved for user ${userId || 'guest'}`);

      return successResponse(
        res,
        suggestions,
        'Search suggestions retrieved successfully',
        200
      );
    } catch (error) {
      logger.error('Error in getSearchSuggestions controller:', error);
      next(error);
    }
  }

  /**
   * Get user search history
   * GET /api/v1/search/history
   */
  async getUserSearchHistory(req, res, next) {
    try {
      const userId = req.user.id || req.user._id;
      const options = {
        page: req.query.page,
        limit: req.query.limit,
      };

      const history = await this.searchService.getUserSearchHistory(userId, options);

      logger.info(`Search history retrieved for user ${userId}`);

      return successResponse(
        res,
        history,
        'Search history retrieved successfully',
        200
      );
    } catch (error) {
      logger.error('Error in getUserSearchHistory controller:', error);
      next(error);
    }
  }

  /**
   * Clear user search history
   * DELETE /api/v1/search/history
   */
  async clearUserSearchHistory(req, res, next) {
    try {
      const userId = req.user.id || req.user._id;

      const result = await this.searchService.clearUserSearchHistory(userId);

      logger.info(`Search history cleared for user ${userId}`);

      return successResponse(
        res,
        result,
        'Search history cleared successfully',
        200
      );
    } catch (error) {
      logger.error('Error in clearUserSearchHistory controller:', error);
      next(error);
    }
  }

  /**
   * Get trending searches
   * GET /api/v1/search/trending
   */
  async getTrendingSearches(req, res, next) {
    try {
      const options = {
        limit: req.query.limit,
        days: req.query.days,
      };

      const trending = await this.searchService.getTrendingSearches(options);

      logger.info('Trending searches retrieved');

      return successResponse(
        res,
        { trending },
        'Trending searches retrieved successfully',
        200
      );
    } catch (error) {
      logger.error('Error in getTrendingSearches controller:', error);
      next(error);
    }
  }
}

module.exports = new SearchController();
