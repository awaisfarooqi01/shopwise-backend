/**
 * Alert Service
 * Business logic for price and availability alerts
 */

const alertRepository = require('../../repositories/alert.repository');
const productRepository = require('../../repositories/product.repository');
const { NotFoundError, ValidationError } = require('../../errors');
const { ERROR_CODES } = require('../../constants/error-codes');
const { logger } = require('../../utils/logger');
const mongoose = require('mongoose');

class AlertService {
  /**
   * Create a price or availability alert
   */
  async createAlert(userId, alertData) {
    try {
      const { product_id, alert_type, target_price, notification_channels } = alertData;

      // Validate IDs
      if (!mongoose.Types.ObjectId.isValid(product_id)) {
        throw new ValidationError('Invalid product ID format', ERROR_CODES.INVALID_OBJECT_ID);
      }

      // Check if product exists
      const product = await productRepository.findById(product_id);
      if (!product) {
        throw new NotFoundError('Product not found', ERROR_CODES.PRODUCT_NOT_FOUND);
      }

      // If alert_type is price_drop, target_price is required
      if (alert_type === 'price_drop') {
        if (target_price === undefined || target_price === null) {
          throw new ValidationError('Target price is required for price drop alerts', ERROR_CODES.VALIDATION_ERROR);
        }
        const currentPrice = product.sale_price || product.price;
        if (target_price >= currentPrice) {
          throw new ValidationError(
            `Target price (${target_price}) must be less than current price (${currentPrice})`,
            ERROR_CODES.VALIDATION_ERROR
          );
        }
      }

      // Check if alert already exists for this product and user
      const existingAlert = await alertRepository.findByProductAndUser(product_id, userId);
      if (existingAlert) {
        // If alert already exists and is active, update target_price
        if (alert_type === 'price_drop') {
          const updated = await alertRepository.update(existingAlert._id, {
            target_price,
            notification_channels: notification_channels || existingAlert.notification_channels,
          });
          logger.info(`Updated existing price alert for user ${userId} and product ${product_id}`);
          return updated;
        }
        logger.info(`Alert already exists for user ${userId} and product ${product_id}`);
        return existingAlert;
      }

      // Create new alert
      const newAlert = await alertRepository.create({
        user_id: userId,
        product_id,
        alert_type,
        target_price,
        notification_channels: {
          email: true,
          sms: false,
          push: true,
          ...notification_channels,
        },
        is_active: true,
      });

      logger.info(`Created new ${alert_type} alert for user ${userId} and product ${product_id}`);
      return newAlert;
    } catch (error) {
      logger.error('Error in createAlert service:', error);
      throw error;
    }
  }

  /**
   * Get all active alerts for a user
   */
  async getUserAlerts(userId, options = {}) {
    try {
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        throw new ValidationError('Invalid user ID format', ERROR_CODES.INVALID_OBJECT_ID);
      }

      const results = await alertRepository.findByUserId(userId, options);
      return results;
    } catch (error) {
      logger.error('Error in getUserAlerts service:', error);
      throw error;
    }
  }

  /**
   * Deactivate/delete an alert
   */
  async deleteAlert(userId, alertId) {
    try {
      if (!mongoose.Types.ObjectId.isValid(alertId)) {
        throw new ValidationError('Invalid alert ID format', ERROR_CODES.INVALID_OBJECT_ID);
      }

      const alert = await alertRepository.findById(alertId);
      if (!alert) {
        throw new NotFoundError('Alert not found', ERROR_CODES.ALERT_NOT_FOUND);
      }

      // Ensure alert belongs to requesting user
      if (alert.user_id.toString() !== userId.toString()) {
        throw new ValidationError('Unauthorized to delete this alert', ERROR_CODES.UNAUTHORIZED);
      }

      // Soft delete by updating is_active to false
      await alertRepository.update(alertId, { is_active: false });
      logger.info(`Deactivated alert ${alertId} for user ${userId}`);

      return { message: 'Alert deleted successfully' };
    } catch (error) {
      logger.error('Error in deleteAlert service:', error);
      throw error;
    }
  }

  /**
   * Check status of alert for a specific product
   */
  async checkProductAlert(userId, productId) {
    try {
      if (!mongoose.Types.ObjectId.isValid(productId)) {
        throw new ValidationError('Invalid product ID format', ERROR_CODES.INVALID_OBJECT_ID);
      }

      const alert = await alertRepository.findByProductAndUser(productId, userId);
      return {
        hasAlert: !!alert,
        alert: alert || null,
      };
    } catch (error) {
      logger.error(`Error checking alert status for product ${productId} and user ${userId}:`, error);
      throw error;
    }
  }
}

module.exports = new AlertService();
