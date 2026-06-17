/**
 * Wishlist Service
 * Business logic for user favorites (wishlist)
 */

const wishlistRepository = require('../../repositories/wishlist.repository');
const productRepository = require('../../repositories/product.repository');
const { NotFoundError, ValidationError } = require('../../errors');
const { ERROR_CODES } = require('../../constants/error-codes');
const { logger } = require('../../utils/logger');
const mongoose = require('mongoose');

class WishlistService {
  /**
   * Toggle product in user's wishlist
   */
  async toggleWishlist(userId, productId) {
    try {
      if (!mongoose.Types.ObjectId.isValid(productId)) {
        throw new ValidationError('Invalid product ID format', ERROR_CODES.INVALID_OBJECT_ID);
      }

      // Check if product exists
      const product = await productRepository.findById(productId);
      if (!product) {
        throw new NotFoundError('Product not found', ERROR_CODES.PRODUCT_NOT_FOUND);
      }

      // Check if it already exists in user's wishlist
      const isFav = await wishlistRepository.exists(userId, productId);

      if (isFav) {
        // Remove from wishlist
        await wishlistRepository.remove(userId, productId);
        logger.info(`Removed product ${productId} from user ${userId}'s wishlist`);
        return {
          added: false,
          message: 'Product removed from favorites',
        };
      } else {
        // Add to wishlist
        await wishlistRepository.add(userId, productId);
        logger.info(`Added product ${productId} to user ${userId}'s wishlist`);
        return {
          added: true,
          message: 'Product added to favorites',
        };
      }
    } catch (error) {
      logger.error('Error in toggleWishlist service:', error);
      throw error;
    }
  }

  /**
   * Remove item from wishlist directly (useful for DELETE route)
   */
  async removeFromWishlist(userId, productId) {
    try {
      if (!mongoose.Types.ObjectId.isValid(productId)) {
        throw new ValidationError('Invalid product ID format', ERROR_CODES.INVALID_OBJECT_ID);
      }

      const result = await wishlistRepository.remove(userId, productId);
      
      if (result.deletedCount === 0) {
        throw new NotFoundError('Item not found in wishlist', ERROR_CODES.NOT_FOUND);
      }

      logger.info(`Removed product ${productId} from user ${userId}'s wishlist`);
      return { message: 'Product removed from favorites' };
    } catch (error) {
      logger.error('Error in removeFromWishlist service:', error);
      throw error;
    }
  }

  /**
   * Get user's wishlist items
   */
  async getWishlist(userId, options = {}) {
    try {
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        throw new ValidationError('Invalid user ID format', ERROR_CODES.INVALID_OBJECT_ID);
      }

      const results = await wishlistRepository.findByUserId(userId, options);
      return results;
    } catch (error) {
      logger.error('Error in getWishlist service:', error);
      throw error;
    }
  }

  /**
   * Check if a product is in a user's wishlist
   */
  async checkWishlist(userId, productId) {
    try {
      if (!mongoose.Types.ObjectId.isValid(productId)) {
        throw new ValidationError('Invalid product ID format', ERROR_CODES.INVALID_OBJECT_ID);
      }

      const inWishlist = await wishlistRepository.exists(userId, productId);
      return { inWishlist };
    } catch (error) {
      logger.error(`Error checking wishlist for product ${productId} and user ${userId}:`, error);
      throw error;
    }
  }
}

module.exports = new WishlistService();
