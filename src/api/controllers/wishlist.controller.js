/**
 * Wishlist Controller
 * Handles HTTP requests for wishlist (favorites) operations
 */

const wishlistService = require('../../services/wishlist/wishlist.service');
const { successResponse } = require('../../utils/response');
const { logger } = require('../../utils/logger');

class WishlistController {
  /**
   * Toggle product in user's wishlist
   * POST /api/v1/wishlist
   */
  async toggleWishlist(req, res, next) {
    try {
      const userId = req.userId || req.user.id || req.user._id;
      const { product_id } = req.body;

      const result = await wishlistService.toggleWishlist(userId, product_id);

      logger.info(`Wishlist toggle for product ${product_id} by user ${userId}: ${result.added}`);
      return successResponse(res, result, result.message);
    } catch (error) {
      logger.error('Error in toggleWishlist controller:', error);
      next(error);
    }
  }

  /**
   * Remove item from wishlist directly
   * DELETE /api/v1/wishlist/:productId
   */
  async removeFromWishlist(req, res, next) {
    try {
      const userId = req.userId || req.user.id || req.user._id;
      const productId = req.params.productId;

      const result = await wishlistService.removeFromWishlist(userId, productId);

      logger.info(`Product ${productId} deleted from user ${userId}'s wishlist`);
      return successResponse(res, result, result.message);
    } catch (error) {
      logger.error('Error in removeFromWishlist controller:', error);
      next(error);
    }
  }

  /**
   * Get user's wishlist items
   * GET /api/v1/wishlist
   */
  async getWishlist(req, res, next) {
    try {
      const userId = req.userId || req.user.id || req.user._id;
      const options = {
        page: req.query.page,
        limit: req.query.limit,
      };

      const result = await wishlistService.getWishlist(userId, options);

      logger.info(`Wishlist retrieved for user ${userId}`);
      return successResponse(res, result, 'Wishlist retrieved successfully');
    } catch (error) {
      logger.error('Error in getWishlist controller:', error);
      next(error);
    }
  }

  /**
   * Check if a product is in a user's wishlist
   * GET /api/v1/wishlist/check/:productId
   */
  async checkWishlist(req, res, next) {
    try {
      const userId = req.userId || req.user.id || req.user._id;
      const productId = req.params.productId;

      const result = await wishlistService.checkWishlist(userId, productId);

      logger.info(`Wishlist check for product ${productId} and user ${userId}`);
      return successResponse(res, result, 'Wishlist status checked successfully');
    } catch (error) {
      logger.error('Error in checkWishlist controller:', error);
      next(error);
    }
  }
}

module.exports = new WishlistController();
