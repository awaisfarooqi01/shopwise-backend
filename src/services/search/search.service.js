/**
 * Search Service
 * Business logic for search operations
 */

const searchHistoryRepository = require('../../repositories/search-history.repository');
const productRepository = require('../../repositories/product.repository');
const { ValidationError } = require('../../errors');
const { ERROR_CODES } = require('../../constants/error-codes');
const { logger } = require('../../utils/logger');
const mongoose = require('mongoose');
const { generateEmbedding } = require('../../utils/embeddings');

class SearchService {
  /**
   * Perform global search across products
   * @param {Object} searchParams - Search parameters
   * @param {string} userId - User ID (optional)
   * @returns {Promise<Object>} Search results
   */
  async globalSearch(searchParams, userId = null) {
    try {
      const {
        query,
        category,
        brand,
        min_price,
        max_price,
        page = 1,
        limit = 20,
        semantic,
      } = searchParams;      // Validate search query
      if (!query || query.trim().length < 2) {
        throw new ValidationError(
          'Search query must be at least 2 characters',
          ERROR_CODES.INVALID_INPUT
        );
      }

      // Build search filters
      const filters = {};

      if (category) filters.category = category;
      if (brand) filters.brand = brand;
      if (min_price) filters.minPrice = parseFloat(min_price);
      if (max_price) filters.maxPrice = parseFloat(max_price);

      // Search products
      let results;
      const isSemantic = semantic === 'true' || semantic === true;

      if (isSemantic) {
        logger.info(`Performing semantic vector search for query: "${query}"`);
        try {
          const queryVector = await generateEmbedding(query.trim());
          if (queryVector && queryVector.length === 384) {
            results = await productRepository.searchSemantic(queryVector, filters, {
              page: parseInt(page),
              limit: parseInt(limit),
            });
            results.query = query.trim();
          } else {
            logger.warn('Failed to generate search vector, falling back to keyword search.');
          }
        } catch (embedError) {
          logger.error('Error generating embedding during query, falling back:', embedError.message);
        }
      }

      if (!results) {
        // Fallback to standard text search
        results = await productRepository.search(query.trim(), filters, {
          page: parseInt(page),
          limit: parseInt(limit),
        });
      }

      // Save search history if user is authenticated
      if (userId) {
        await this._saveSearchHistory(userId, {
          query: query.trim(),
          filters: {
            category_id: category || null,
            brand: brand || null,
            min_price: min_price ? parseFloat(min_price) : null,
            max_price: max_price ? parseFloat(max_price) : null,
            results_count: results.pagination.total,
          },
        });
      }

      logger.info(`Global search performed: "${query}" - ${results.pagination.total} results`);
      return results;
    } catch (error) {
      logger.error('Error performing global search:', error);
      throw error;
    }
  }

  /**
   * Get search suggestions based on user history and popular queries
   * @param {string} userId - User ID
   * @param {string} query - Partial query
   * @returns {Promise<Object>} Search suggestions
   */
  async getSearchSuggestions(userId = null, query = '') {
    try {
      // Validate user ID if provided
      if (userId && !mongoose.Types.ObjectId.isValid(userId)) {
        throw new ValidationError('Invalid user ID', ERROR_CODES.INVALID_OBJECT_ID);
      }

      const suggestions = {
        user_history: [],
        popular: [],
      };

      // Get user's search history (recent history if query < 2, else filtered match)
      if (userId) {
        suggestions.user_history = await searchHistoryRepository.getSuggestions(
          userId,
          query,
          5
        );
      }

      // Get matching global suggestions (from other users) if query length is >= 2
      if (query.trim().length >= 2) {
        const userHistoryQueries = suggestions.user_history.map(item => item.query);
        suggestions.popular = await searchHistoryRepository.getGlobalSuggestions(
          query,
          userHistoryQueries,
          5
        );
      } else {
        suggestions.popular = [];
      }

      logger.info(`Search suggestions retrieved for user ${userId}`);
      return suggestions;
    } catch (error) {
      logger.error('Error getting search suggestions:', error);
      throw error;
    }
  }

  /**
   * Get user's search history
   * @param {string} userId - User ID
   * @param {Object} options - Query options
   * @returns {Promise<Object>} Search history with pagination
   */
  async getUserSearchHistory(userId, options = {}) {
    try {
      // Validate user ID
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        throw new ValidationError('Invalid user ID', ERROR_CODES.INVALID_OBJECT_ID);
      }

      const { page = 1, limit = 20 } = options;

      const history = await searchHistoryRepository.findByUserId(userId, {
        page: parseInt(page),
        limit: parseInt(limit),
      });

      logger.info(`Search history retrieved for user ${userId}`);
      return history;
    } catch (error) {
      logger.error('Error getting user search history:', error);
      throw error;
    }
  }

  /**
   * Clear user's search history
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Result
   */
  async clearUserSearchHistory(userId) {
    try {
      // Validate user ID
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        throw new ValidationError('Invalid user ID', ERROR_CODES.INVALID_OBJECT_ID);
      }

      const result = await searchHistoryRepository.deleteByUserId(userId);

      logger.info(`Search history cleared for user ${userId} - ${result.deletedCount} entries`);
      return {
        message: 'Search history cleared successfully',
        deletedCount: result.deletedCount,
      };
    } catch (error) {
      logger.error('Error clearing user search history:', error);
      throw error;
    }
  }

  /**
   * Get trending searches
   * @param {Object} options - Query options
   * @returns {Promise<Array>} Trending searches
   */
  async getTrendingSearches(options = {}) {
    try {
      const { limit = 10, days = 7 } = options;

      const dateFrom = new Date();
      dateFrom.setDate(dateFrom.getDate() - days);

      const trending = await searchHistoryRepository.getPopularQueries(
        parseInt(limit),
        { from: dateFrom }
      );

      logger.info(`Trending searches retrieved - last ${days} days`);
      return trending;
    } catch (error) {
      logger.error('Error getting trending searches:', error);
      throw error;
    }
  }

  /**
   * Save search history entry
   * @private
   * @param {string} userId - User ID
   * @param {Object} searchData - Search data
   * @returns {Promise<void>}
   */
  async _saveSearchHistory(userId, searchData) {
    try {
      await searchHistoryRepository.create({
        user_id: userId,
        query: searchData.query,
        filters: searchData.filters,
        timestamp: new Date(),
      });
    } catch (error) {
      // Don't throw - search history is not critical
      logger.error('Error saving search history:', error);
    }
  }
}

module.exports = SearchService;
