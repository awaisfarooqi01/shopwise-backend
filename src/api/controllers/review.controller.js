/**
 * Review Controller
 * Handles HTTP requests for review operations
 */

const ReviewService = require('../../services/review/review.service');
const { successResponse } = require('../../utils/response');
const { logger } = require('../../utils/logger');

class ReviewController {
  constructor() {
    this.reviewService = new ReviewService();
  }

  /**
   * Get reviews for a product
   * GET /products/:productId/reviews
   */
  async getProductReviews(req, res, next) {
    try {
      const { productId } = req.params;
      const {
        page = 1,
        limit = 20,
        sort_by = 'date',
        order = 'desc',
        rating = null,
        verified_only = false,
        sentiment = null,
      } = req.query;

      const result = await this.reviewService.getProductReviews(productId, {
        page: parseInt(page),
        limit: parseInt(limit),
        sort_by,
        order,
        rating,
        verified_only,
        sentiment,
      });

      logger.info(`Retrieved reviews for product ${productId}`, {
        count: result.reviews.length,
        page: result.pagination.page,
      });

      return successResponse(
        res,
        result,
        'Product reviews retrieved successfully',
        200
      );
    } catch (error) {
      logger.error('Error in getProductReviews controller:', error);
      next(error);
    }
  }

  /**
   * Get review by ID
   * GET /reviews/:id
   */
  async getReviewById(req, res, next) {
    try {
      const { id } = req.params;

      const review = await this.reviewService.getReviewById(id);

      logger.info(`Retrieved review ${id}`);

      return successResponse(
        res,
        { review },
        'Review retrieved successfully',
        200
      );
    } catch (error) {
      logger.error('Error in getReviewById controller:', error);
      next(error);
    }
  }

  /**
   * Get sentiment analysis for product reviews
   * GET /products/:productId/reviews/sentiment
   */
  async getProductSentimentAnalysis(req, res, next) {
    try {
      const { productId } = req.params;

      const sentimentData = await this.reviewService.getProductSentimentAnalysis(
        productId
      );

      logger.info(`Retrieved sentiment analysis for product ${productId}`);

      return successResponse(
        res,
        sentimentData,
        'Sentiment analysis retrieved successfully',
        200
      );
    } catch (error) {
      logger.error('Error in getProductSentimentAnalysis controller:', error);
      next(error);
    }
  }

  /**
   * Get review statistics for a product
   * GET /products/:productId/reviews/stats
   */
  async getReviewStats(req, res, next) {
    try {
      const { productId } = req.params;

      const stats = await this.reviewService.getReviewStats(productId);

      logger.info(`Retrieved review stats for product ${productId}`);

      return successResponse(
        res,
        stats,
        'Review statistics retrieved successfully',
        200
      );
    } catch (error) {
      logger.error('Error in getReviewStats controller:', error);
      next(error);
    }
  }

  /**
   * Get most helpful reviews for a product
   * GET /products/:productId/reviews/helpful
   */
  async getMostHelpfulReviews(req, res, next) {
    try {
      const { productId } = req.params;
      const { limit = 5 } = req.query;

      const result = await this.reviewService.getMostHelpfulReviews(
        productId,
        parseInt(limit)
      );

      logger.info(`Retrieved most helpful reviews for product ${productId}`, {
        count: result.reviews.length,
      });

      return successResponse(
        res,
        result,
        'Most helpful reviews retrieved successfully',
        200
      );
    } catch (error) {
      logger.error('Error in getMostHelpfulReviews controller:', error);
      next(error);
    }
  }

  /**
   * Mark review as helpful
   * POST /reviews/:id/helpful
   */
  async markReviewAsHelpful(req, res, next) {
    try {
      const { id } = req.params;

      const review = await this.reviewService.markReviewAsHelpful(id);

      logger.info(`Marked review ${id} as helpful`);

      return successResponse(
        res,
        { review },
        'Review marked as helpful',
        200
      );
    } catch (error) {
      logger.error('Error in markReviewAsHelpful controller:', error);
      next(error);
    }
  }
}

module.exports = new ReviewController();
