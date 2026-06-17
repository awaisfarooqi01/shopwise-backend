/**
 * Alert Repository
 * Data access layer for alert operations
 */

const Alert = require('../models/alert.model');
const { logger } = require('../utils/logger');
const { DatabaseError } = require('../errors');
const { ERROR_CODES } = require('../constants/error-codes');

class AlertRepository {
  async create(alertData) {
    try {
      const alert = await Alert.create(alertData);
      return alert;
    } catch (error) {
      logger.error('Error creating alert:', error);
      throw error;
    }
  }

  async findById(id) {
    try {
      const alert = await Alert.findById(id).lean();
      return alert;
    } catch (error) {
      logger.error(`Error finding alert by ID ${id}:`, error);
      throw error;
    }
  }

  async findByUserId(userId, options = {}) {
    try {
      const { page = 1, limit = 20 } = options;
      const skip = (page - 1) * limit;

      const [alerts, total] = await Promise.all([
        Alert.find({ user_id: userId, is_active: true })
          .populate('product_id', 'name price sale_price media platform_name')
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        Alert.countDocuments({ user_id: userId, is_active: true }),
      ]);

      return {
        alerts,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      logger.error('Error finding alerts by user ID:', error);
      throw error;
    }
  }

  async findByProductAndUser(productId, userId) {
    try {
      const alert = await Alert.findOne({
        product_id: productId,
        user_id: userId,
        is_active: true,
      }).lean();
      return alert;
    } catch (error) {
      logger.error(`Error finding alert for product ${productId} and user ${userId}:`, error);
      throw error;
    }
  }

  async update(id, updateData) {
    try {
      const alert = await Alert.findByIdAndUpdate(id, updateData, { new: true });
      return alert;
    } catch (error) {
      logger.error(`Error updating alert ${id}:`, error);
      throw error;
    }
  }

  async delete(id) {
    try {
      const result = await Alert.findByIdAndDelete(id);
      return result;
    } catch (error) {
      logger.error(`Error deleting alert ${id}:`, error);
      throw error;
    }
  }

  async deleteByProductAndUser(productId, userId) {
    try {
      const result = await Alert.deleteOne({
        product_id: productId,
        user_id: userId,
        is_active: true,
      });
      return result;
    } catch (error) {
      logger.error(`Error deleting alert for product ${productId} and user ${userId}:`, error);
      throw error;
    }
  }
}

module.exports = new AlertRepository();
