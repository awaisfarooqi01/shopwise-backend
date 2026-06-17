/**
 * Wishlist Repository
 * Data access layer for wishlist (favorites) operations
 */

const Wishlist = require('../models/wishlist.model');
const { logger } = require('../utils/logger');
const mongoose = require('mongoose');

class WishlistRepository {
  async add(userId, productId) {
    try {
      // Use findOneAndUpdate with upsert to avoid duplicate key errors
      const entry = await Wishlist.findOneAndUpdate(
        { user_id: userId, product_id: productId },
        { user_id: userId, product_id: productId },
        { upsert: true, new: true }
      );
      return entry;
    } catch (error) {
      logger.error(`Error adding product ${productId} to wishlist for user ${userId}:`, error);
      throw error;
    }
  }

  async remove(userId, productId) {
    try {
      const result = await Wishlist.deleteOne({
        user_id: userId,
        product_id: productId,
      });
      return result;
    } catch (error) {
      logger.error(`Error removing product ${productId} from wishlist for user ${userId}:`, error);
      throw error;
    }
  }

  async findByUserId(userId, options = {}) {
    try {
      const { page = 1, limit = 20 } = options;
      const skip = (page - 1) * limit;

      const [items, total] = await Promise.all([
        Wishlist.find({ user_id: userId })
          .populate({
            path: 'product_id',
            select: 'name price sale_price media average_rating review_count availability platform_name condition brand original_url',
          })
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        Wishlist.countDocuments({ user_id: userId }),
      ]);

      // Flatten items to return products list directly
      const products = items
        .filter((item) => item.product_id !== null)
        .map((item) => item.product_id);

      return {
        products,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      logger.error(`Error finding wishlist for user ${userId}:`, error);
      throw error;
    }
  }

  async exists(userId, productId) {
    try {
      const entry = await Wishlist.findOne({
        user_id: userId,
        product_id: productId,
      }).lean();
      return !!entry;
    } catch (error) {
      logger.error(`Error checking wishlist existence for product ${productId} and user ${userId}:`, error);
      throw error;
    }
  }
}

module.exports = new WishlistRepository();
