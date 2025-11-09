/**
 * Review Repository
 * Data access layer for review operations
 */

const Review = require('../models/review.model');
const { DatabaseError } = require('../errors');
const { ERROR_CODES } = require('../constants/error-codes');
const { logger } = require('../utils/logger');

class ReviewRepository {
  /**
   * Find reviews by product ID with pagination and filters
   * @param {string} productId - Product ID
   * @param {Object} options - Query options
   * @returns {Promise<Object>} Reviews with pagination info
   */
  async findByProductId(productId, options = {}) {
    try {
      const {
        page = 1,
        limit = 20,
        sort_by = 'date',
        order = 'desc',
        rating = null,
        verified_only = false,
        sentiment = null,
      } = options;

      const skip = (page - 1) * limit;

      // Build filter query
      const filter = {
        product_id: productId,
      };

      if (rating) {
        filter.rating = parseInt(rating);
      }

      if (verified_only === true || verified_only === 'true') {
        filter.verified_purchase = true;
      }

      if (sentiment) {
        filter['sentiment_analysis.sentiment'] = sentiment;
      }

      // Build sort query
      let sortQuery = {};
      switch (sort_by) {
        case 'date':
          sortQuery = { review_date: order === 'asc' ? 1 : -1 };
          break;
        case 'rating':
          sortQuery = { rating: order === 'asc' ? 1 : -1 };
          break;
        case 'helpfulness':
        case 'helpful':
          sortQuery = { helpful_votes: order === 'asc' ? 1 : -1 };
          break;
        default:
          sortQuery = { review_date: -1 };
      }

      // Execute query
      const [reviews, total] = await Promise.all([
        Review.find(filter)
          .sort(sortQuery)
          .skip(skip)
          .limit(parseInt(limit))
          .select('-__v')
          .lean(),
        Review.countDocuments(filter),
      ]);

      return {
        reviews,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      logger.error('Error finding reviews by product ID:', error);
      throw new DatabaseError(
        'Failed to fetch reviews',
        ERROR_CODES.DATABASE_QUERY_FAILED
      );
    }
  }

  /**
   * Find review by ID
   * @param {string} reviewId - Review ID
   * @returns {Promise<Object>} Review object
   */
  async findById(reviewId) {
    try {
      return await Review.findById(reviewId)
        .populate('product_id', 'name brand media.images')
        .select('-__v')
        .lean();
    } catch (error) {
      logger.error('Error finding review by ID:', error);
      throw new DatabaseError(
        'Failed to fetch review',
        ERROR_CODES.DATABASE_QUERY_FAILED
      );
    }
  }

  /**
   * Get sentiment analysis summary for a product
   * @param {string} productId - Product ID
   * @returns {Promise<Object>} Sentiment analysis summary
   */
  async getSentimentAnalysis(productId) {
    try {
      const result = await Review.aggregate([
        {
          $match: {
            product_id: productId,
            'sentiment_analysis.sentiment': { $exists: true },
          },
        },
        {
          $group: {
            _id: '$sentiment_analysis.sentiment',
            count: { $sum: 1 },
            avgScore: { $avg: '$sentiment_analysis.score' },
            avgRating: { $avg: '$rating' },
          },
        },
      ]);

      // Get total reviews count
      const totalReviews = await Review.countDocuments({
        product_id: productId,
      });

      // Get rating distribution
      const ratingDistribution = await Review.aggregate([
        { $match: { product_id: productId } },
        {
          $group: {
            _id: '$rating',
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: -1 } },
      ]);

      // Get common keywords
      const keywords = await Review.aggregate([
        {
          $match: {
            product_id: productId,
            'sentiment_analysis.keywords': { $exists: true, $ne: [] },
          },
        },
        { $unwind: '$sentiment_analysis.keywords' },
        {
          $group: {
            _id: '$sentiment_analysis.keywords',
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]);

      // Get negative reasons
      const negativeReasons = await Review.aggregate([
        {
          $match: {
            product_id: productId,
            'sentiment_analysis.primary_negative_reason': { $exists: true },
          },
        },
        {
          $group: {
            _id: '$sentiment_analysis.primary_negative_reason',
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
      ]);

      // Get verified vs unverified count
      const verificationStats = await Review.aggregate([
        { $match: { product_id: productId } },
        {
          $group: {
            _id: '$verified_purchase',
            count: { $sum: 1 },
            avgRating: { $avg: '$rating' },
          },
        },
      ]);

      // Transform sentiment data
      const sentimentBreakdown = {
        positive: 0,
        negative: 0,
        neutral: 0,
      };

      result.forEach((item) => {
        sentimentBreakdown[item._id] = {
          count: item.count,
          percentage: ((item.count / totalReviews) * 100).toFixed(2),
          avgScore: item.avgScore?.toFixed(2) || 0,
          avgRating: item.avgRating?.toFixed(1) || 0,
        };
      });

      // Transform rating distribution
      const ratingBreakdown = {};
      ratingDistribution.forEach((item) => {
        ratingBreakdown[item._id] = {
          count: item.count,
          percentage: ((item.count / totalReviews) * 100).toFixed(2),
        };
      });

      // Transform verification stats
      const verifiedStats = {
        verified: 0,
        unverified: 0,
      };

      verificationStats.forEach((item) => {
        const key = item._id ? 'verified' : 'unverified';
        verifiedStats[key] = {
          count: item.count,
          percentage: ((item.count / totalReviews) * 100).toFixed(2),
          avgRating: item.avgRating?.toFixed(1) || 0,
        };
      });

      return {
        totalReviews,
        sentimentBreakdown,
        ratingBreakdown,
        verificationStats: verifiedStats,
        topKeywords: keywords.map((k) => ({
          keyword: k._id,
          count: k.count,
        })),
        negativeReasons: negativeReasons.map((r) => ({
          reason: r._id,
          count: r.count,
          percentage: ((r.count / totalReviews) * 100).toFixed(2),
        })),
      };
    } catch (error) {
      logger.error('Error getting sentiment analysis:', error);
      throw new DatabaseError(
        'Failed to fetch sentiment analysis',
        ERROR_CODES.DATABASE_QUERY_FAILED
      );
    }
  }

  /**
   * Get review statistics for a product
   * @param {string} productId - Product ID
   * @returns {Promise<Object>} Review statistics
   */
  async getReviewStats(productId) {
    try {
      const stats = await Review.aggregate([
        { $match: { product_id: productId } },
        {
          $group: {
            _id: null,
            totalReviews: { $sum: 1 },
            avgRating: { $avg: '$rating' },
            minRating: { $min: '$rating' },
            maxRating: { $max: '$rating' },
            totalHelpfulVotes: { $sum: '$helpful_votes' },
            verifiedReviews: {
              $sum: { $cond: ['$verified_purchase', 1, 0] },
            },
            withImages: {
              $sum: {
                $cond: [{ $gt: [{ $size: { $ifNull: ['$images', []] } }, 0] }, 1, 0],
              },
            },
          },
        },
      ]);

      if (stats.length === 0) {
        return {
          totalReviews: 0,
          avgRating: 0,
          minRating: 0,
          maxRating: 0,
          totalHelpfulVotes: 0,
          verifiedReviews: 0,
          withImages: 0,
        };
      }

      const result = stats[0];
      delete result._id;

      return {
        ...result,
        avgRating: parseFloat(result.avgRating?.toFixed(1) || 0),
      };
    } catch (error) {
      logger.error('Error getting review stats:', error);
      throw new DatabaseError(
        'Failed to fetch review statistics',
        ERROR_CODES.DATABASE_QUERY_FAILED
      );
    }
  }

  /**
   * Create a new review
   * @param {Object} reviewData - Review data
   * @returns {Promise<Object>} Created review
   */
  async create(reviewData) {
    try {
      const review = new Review(reviewData);
      return await review.save();
    } catch (error) {
      logger.error('Error creating review:', error);
      throw new DatabaseError(
        'Failed to create review',
        ERROR_CODES.DATABASE_QUERY_FAILED
      );
    }
  }

  /**
   * Update a review
   * @param {string} reviewId - Review ID
   * @param {Object} updateData - Data to update
   * @returns {Promise<Object>} Updated review
   */
  async update(reviewId, updateData) {
    try {
      return await Review.findByIdAndUpdate(reviewId, updateData, {
        new: true,
        runValidators: true,
      }).lean();
    } catch (error) {
      logger.error('Error updating review:', error);
      throw new DatabaseError(
        'Failed to update review',
        ERROR_CODES.DATABASE_QUERY_FAILED
      );
    }
  }

  /**
   * Delete a review
   * @param {string} reviewId - Review ID
   * @returns {Promise<Object>} Deleted review
   */
  async delete(reviewId) {
    try {
      return await Review.findByIdAndDelete(reviewId).lean();
    } catch (error) {
      logger.error('Error deleting review:', error);
      throw new DatabaseError(
        'Failed to delete review',
        ERROR_CODES.DATABASE_QUERY_FAILED
      );
    }
  }

  /**
   * Get helpful reviews for a product
   * @param {string} productId - Product ID
   * @param {number} limit - Number of reviews to return
   * @returns {Promise<Array>} Most helpful reviews
   */
  async getMostHelpful(productId, limit = 5) {
    try {
      return await Review.find({ product_id: productId })
        .sort({ helpful_votes: -1 })
        .limit(limit)
        .select('-__v')
        .lean();
    } catch (error) {
      logger.error('Error getting most helpful reviews:', error);
      throw new DatabaseError(
        'Failed to fetch helpful reviews',
        ERROR_CODES.DATABASE_QUERY_FAILED
      );
    }
  }

  /**
   * Increment helpful votes for a review
   * @param {string} reviewId - Review ID
   * @returns {Promise<Object>} Updated review
   */
  async incrementHelpfulVotes(reviewId) {
    try {
      return await Review.findByIdAndUpdate(
        reviewId,
        { $inc: { helpful_votes: 1 } },
        { new: true }
      ).lean();
    } catch (error) {
      logger.error('Error incrementing helpful votes:', error);
      throw new DatabaseError(
        'Failed to update helpful votes',
        ERROR_CODES.DATABASE_QUERY_FAILED
      );
    }
  }
}

module.exports = ReviewRepository;
