/**
 * Search History Repository
 * Data access layer for search history operations
 */

const SearchHistory = require('../models/search-history.model');
const { logger } = require('../utils/logger');
const mongoose = require('mongoose');

class SearchHistoryRepository {
  /**
   * Create search history entry
   * @param {Object} searchData - Search history data
   * @returns {Promise<Object>} Created search history
   */
  async create(searchData) {
    try {
      const normalizedQuery = searchData.query.trim();
      const searchHistory = await SearchHistory.findOneAndUpdate(
        {
          user_id: searchData.user_id,
          query: { $regex: new RegExp(`^${normalizedQuery.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')}$`, 'i') }
        },
        {
          $set: {
            query: normalizedQuery,
            filters: searchData.filters,
            timestamp: searchData.timestamp || new Date()
          }
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      return searchHistory;
    } catch (error) {
      logger.error('Error creating search history:', error);
      throw error;
    }
  }

  /**
   * Find search history by user ID with pagination
   * @param {string} userId - User ID
   * @param {Object} options - Query options
   * @returns {Promise<Object>} Search history with pagination
   */
  async findByUserId(userId, options = {}) {
    try {
      const { page = 1, limit = 20 } = options;
      const skip = (page - 1) * limit;

      const [searches, total] = await Promise.all([
        SearchHistory.find({ user_id: userId })
          .populate('product_id', 'name price image_url')
          .populate('filters.category_id', 'name')
          .sort({ timestamp: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        SearchHistory.countDocuments({ user_id: userId }),
      ]);

      return {
        searches,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      logger.error('Error finding search history by user ID:', error);
      throw error;
    }
  }

  /**
   * Get search suggestions based on user's search history
   * @param {string} userId - User ID
   * @param {string} query - Partial query
   * @param {number} limit - Number of suggestions
   * @returns {Promise<Array>} Search suggestions
   */  async getSuggestions(userId, query = '', limit = 10) {
    try {
      const matchStage = {
        user_id: new mongoose.Types.ObjectId(userId)
      };

      if (query.trim().length >= 2) {
        matchStage.query = new RegExp(query.trim(), 'i');
      }

      const suggestions = await SearchHistory.aggregate([
        {
          $match: matchStage,
        },
        {
          $group: {
            _id: '$query',
            count: { $sum: 1 },
            lastSearched: { $max: '$timestamp' },
          },
        },
        {
          $sort: { lastSearched: -1, count: -1 },
        },
        {
          $limit: limit,
        },
        {
          $project: {
            _id: 0,
            query: '$_id',
            count: 1,
          },
        },
      ]);

      return suggestions;
    } catch (error) {
      logger.error('Error getting search suggestions:', error);
      throw error;
    }
  }

  /**
   * Get search suggestions globally matching search query (from other users)
   * @param {string} query - Partial query
   * @param {Array<string>} excludeQueries - Queries to exclude
   * @param {number} limit - Number of suggestions
   * @returns {Promise<Array>} Global search suggestions
   */
  async getGlobalSuggestions(query, excludeQueries = [], limit = 10) {
    try {
      const matchStage = {
        query: new RegExp(query.trim(), 'i'),
      };
      
      if (excludeQueries.length > 0) {
        matchStage.query = {
          $regex: new RegExp(query.trim(), 'i'),
          $nin: excludeQueries
        };
      }

      const suggestions = await SearchHistory.aggregate([
        {
          $match: matchStage,
        },
        {
          $group: {
            _id: '$query',
            count: { $sum: 1 },
            lastSearched: { $max: '$timestamp' },
          },
        },
        {
          $sort: { count: -1, lastSearched: -1 },
        },
        {
          $limit: limit,
        },
        {
          $project: {
            _id: 0,
            query: '$_id',
            count: 1,
          },
        },
      ]);

      return suggestions;
    } catch (error) {
      logger.error('Error getting global suggestions:', error);
      throw error;
    }
  }

  /**
   * Get popular search queries globally
   * @param {number} limit - Number of popular queries
   * @param {Object} dateRange - Date range filter
   * @returns {Promise<Array>} Popular queries
   */
  async getPopularQueries(limit = 10, dateRange = {}) {
    try {
      const matchStage = {};
      
      if (dateRange.from || dateRange.to) {
        matchStage.timestamp = {};
        if (dateRange.from) matchStage.timestamp.$gte = new Date(dateRange.from);
        if (dateRange.to) matchStage.timestamp.$lte = new Date(dateRange.to);
      }

      const pipeline = [];
      
      if (Object.keys(matchStage).length > 0) {
        pipeline.push({ $match: matchStage });
      }

      pipeline.push(
        {
          $group: {
            _id: '$query',
            count: { $sum: 1 },
            avgResultsCount: { $avg: '$filters.results_count' },
          },
        },
        {
          $sort: { count: -1 },
        },
        {
          $limit: limit,
        },
        {
          $project: {
            _id: 0,
            query: '$_id',
            searchCount: '$count',
            avgResults: { $round: ['$avgResultsCount', 0] },
          },
        }
      );

      const popularQueries = await SearchHistory.aggregate(pipeline);
      return popularQueries;
    } catch (error) {
      logger.error('Error getting popular queries:', error);
      throw error;
    }
  }

  /**
   * Delete search history entries older than specified date
   * @param {Date} beforeDate - Delete entries before this date
   * @returns {Promise<Object>} Deletion result
   */
  async deleteOldEntries(beforeDate) {
    try {
      const result = await SearchHistory.deleteMany({
        timestamp: { $lt: beforeDate },
      });
      return result;
    } catch (error) {
      logger.error('Error deleting old search history:', error);
      throw error;
    }
  }

  /**
   * Delete user's search history
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Deletion result
   */
  async deleteByUserId(userId) {
    try {
      const result = await SearchHistory.deleteMany({ user_id: userId });
      return result;
    } catch (error) {
      logger.error('Error deleting user search history:', error);
      throw error;
    }
  }

  /**
   * Get search analytics for a user
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Search analytics
   */  async getUserSearchAnalytics(userId) {
    try {
      const analytics = await SearchHistory.aggregate([
        {
          $match: { user_id: new mongoose.Types.ObjectId(userId) },
        },
        {
          $facet: {
            totalSearches: [{ $count: 'count' }],
            topQueries: [
              {
                $group: {
                  _id: '$query',
                  count: { $sum: 1 },
                },
              },
              { $sort: { count: -1 } },
              { $limit: 5 },
            ],
            topCategories: [
              {
                $match: { 'filters.category_id': { $exists: true } },
              },
              {
                $group: {
                  _id: '$filters.category_name',
                  count: { $sum: 1 },
                },
              },
              { $sort: { count: -1 } },
              { $limit: 5 },
            ],
            topBrands: [
              {
                $match: { 'filters.brand': { $exists: true } },
              },
              {
                $group: {
                  _id: '$filters.brand',
                  count: { $sum: 1 },
                },
              },
              { $sort: { count: -1 } },
              { $limit: 5 },
            ],
          },
        },
      ]);

      return analytics[0];
    } catch (error) {
      logger.error('Error getting user search analytics:', error);
      throw error;
    }
  }
}

module.exports = new SearchHistoryRepository();
