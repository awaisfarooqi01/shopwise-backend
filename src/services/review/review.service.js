/**
 * Review Service
 * Business logic for review operations
 */

const ReviewRepository = require('../../repositories/review.repository');
const { NotFoundError, ValidationError } = require('../../errors');
const { ERROR_CODES } = require('../../constants/error-codes');
const { logger } = require('../../utils/logger');
const mongoose = require('mongoose');

class ReviewService {
  constructor() {
    this.reviewRepository = new ReviewRepository();
  }

  /**
   * Get reviews for a product
   * @param {string} productId - Product ID
   * @param {Object} options - Query options
   * @returns {Promise<Object>} Reviews with pagination
   */
  async getProductReviews(productId, options = {}) {
    try {
      // Validate ObjectId
      if (!mongoose.Types.ObjectId.isValid(productId)) {
        throw new ValidationError(
          'Invalid product ID format',
          ERROR_CODES.VALIDATION_ERROR
        );
      }

      const result = await this.reviewRepository.findByProductId(
        new mongoose.Types.ObjectId(productId),
        options
      );

      logger.info(`Retrieved ${result.reviews.length} reviews for product ${productId}`);

      return {
        reviews: result.reviews,
        pagination: result.pagination,
        filters: {
          rating: options.rating || null,
          verified_only: options.verified_only || false,
          sentiment: options.sentiment || null,
          sort_by: options.sort_by || 'date',
          order: options.order || 'desc',
        },
      };
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      logger.error('Error getting product reviews:', error);
      throw error;
    }
  }

  /**
   * Get review by ID
   * @param {string} reviewId - Review ID
   * @returns {Promise<Object>} Review object
   */
  async getReviewById(reviewId) {
    try {
      // Validate ObjectId
      if (!mongoose.Types.ObjectId.isValid(reviewId)) {
        throw new ValidationError(
          'Invalid review ID format',
          ERROR_CODES.VALIDATION_ERROR
        );
      }

      const review = await this.reviewRepository.findById(reviewId);

      if (!review) {
        throw new NotFoundError(
          'Review not found',
          ERROR_CODES.REVIEW_NOT_FOUND
        );
      }

      logger.info(`Retrieved review ${reviewId}`);

      return review;
    } catch (error) {
      if (error instanceof ValidationError || error instanceof NotFoundError) {
        throw error;
      }
      logger.error('Error getting review by ID:', error);
      throw error;
    }
  }

  /**
   * Get sentiment analysis for a product's reviews
   * @param {string} productId - Product ID
   * @returns {Promise<Object>} Sentiment analysis summary
   */
  async getProductSentimentAnalysis(productId) {
    try {
      // Validate ObjectId
      if (!mongoose.Types.ObjectId.isValid(productId)) {
        throw new ValidationError(
          'Invalid product ID format',
          ERROR_CODES.VALIDATION_ERROR
        );
      }

      const sentimentData = await this.reviewRepository.getSentimentAnalysis(
        new mongoose.Types.ObjectId(productId)
      );

      // Calculate overall sentiment score
      const overallSentiment = this._calculateOverallSentiment(
        sentimentData.sentimentBreakdown
      );

      logger.info(`Retrieved sentiment analysis for product ${productId}`);

      return {
        productId,
        overallSentiment,
        ...sentimentData,
        generatedAt: new Date(),
      };
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      logger.error('Error getting sentiment analysis:', error);
      throw error;
    }
  }

  /**
   * Get review statistics for a product
   * @param {string} productId - Product ID
   * @returns {Promise<Object>} Review statistics
   */
  async getReviewStats(productId) {
    try {
      // Validate ObjectId
      if (!mongoose.Types.ObjectId.isValid(productId)) {
        throw new ValidationError(
          'Invalid product ID format',
          ERROR_CODES.VALIDATION_ERROR
        );
      }

      const stats = await this.reviewRepository.getReviewStats(
        new mongoose.Types.ObjectId(productId)
      );

      logger.info(`Retrieved review stats for product ${productId}`);

      return {
        productId,
        ...stats,
      };
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      logger.error('Error getting review stats:', error);
      throw error;
    }
  }

  /**
   * Get most helpful reviews for a product
   * @param {string} productId - Product ID
   * @param {number} limit - Number of reviews to return
   * @returns {Promise<Array>} Most helpful reviews
   */
  async getMostHelpfulReviews(productId, limit = 5) {
    try {
      // Validate ObjectId
      if (!mongoose.Types.ObjectId.isValid(productId)) {
        throw new ValidationError(
          'Invalid product ID format',
          ERROR_CODES.VALIDATION_ERROR
        );
      }

      const reviews = await this.reviewRepository.getMostHelpful(
        new mongoose.Types.ObjectId(productId),
        limit
      );

      logger.info(`Retrieved ${reviews.length} most helpful reviews for product ${productId}`);

      return {
        productId,
        reviews,
        limit,
      };
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      logger.error('Error getting most helpful reviews:', error);
      throw error;
    }
  }

  /**
   * Mark review as helpful
   * @param {string} reviewId - Review ID
   * @returns {Promise<Object>} Updated review
   */
  async markReviewAsHelpful(reviewId) {
    try {
      // Validate ObjectId
      if (!mongoose.Types.ObjectId.isValid(reviewId)) {
        throw new ValidationError(
          'Invalid review ID format',
          ERROR_CODES.VALIDATION_ERROR
        );
      }

      // Check if review exists
      const existingReview = await this.reviewRepository.findById(reviewId);
      if (!existingReview) {
        throw new NotFoundError(
          'Review not found',
          ERROR_CODES.REVIEW_NOT_FOUND
        );
      }

      const updatedReview = await this.reviewRepository.incrementHelpfulVotes(reviewId);

      logger.info(`Marked review ${reviewId} as helpful`);

      return updatedReview;
    } catch (error) {
      if (error instanceof ValidationError || error instanceof NotFoundError) {
        throw error;
      }
      logger.error('Error marking review as helpful:', error);
      throw error;
    }
  }

  /**
   * Calculate overall sentiment from breakdown
   * @private
   * @param {Object} sentimentBreakdown - Sentiment breakdown data
   * @returns {string} Overall sentiment
   */
  _calculateOverallSentiment(sentimentBreakdown) {
    const positive = sentimentBreakdown.positive?.count || 0;
    const negative = sentimentBreakdown.negative?.count || 0;
    const neutral = sentimentBreakdown.neutral?.count || 0;

    const total = positive + negative + neutral;

    if (total === 0) {
      return 'neutral';
    }

    const positivePercentage = (positive / total) * 100;
    const negativePercentage = (negative / total) * 100;

    if (positivePercentage >= 60) {
      return 'mostly_positive';
    } else if (positivePercentage >= 40) {
      return 'mixed';
    } else if (negativePercentage >= 60) {
      return 'mostly_negative';
    } else {
      return 'neutral';
    }
  }
}

module.exports = ReviewService;
