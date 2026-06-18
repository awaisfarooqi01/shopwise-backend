/**
 * Notification Service
 * Business logic for user notifications
 */

const notificationRepository = require('../../repositories/notification.repository');
const { ValidationError, NotFoundError } = require('../../errors');
const { ERROR_CODES } = require('../../constants/error-codes');
const { logger } = require('../../utils/logger');
const mongoose = require('mongoose');

class NotificationService {
  /**
   * Get all notifications for a user (paginated)
   * @param {string} userId - User ID
   * @param {Object} options - Pagination options
   * @returns {Promise<Object>} Notifications list and count
   */
  async getUserNotifications(userId, options = {}) {
    try {
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        throw new ValidationError('Invalid user ID format', ERROR_CODES.INVALID_OBJECT_ID);
      }

      const result = await notificationRepository.findByUserId(userId, options);
      return result;
    } catch (error) {
      logger.error('Error in getUserNotifications service:', error);
      throw error;
    }
  }

  /**
   * Mark a notification as read
   * @param {string} id - Notification ID
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Updated notification
   */
  async markNotificationRead(id, userId) {
    try {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new ValidationError('Invalid notification ID format', ERROR_CODES.INVALID_OBJECT_ID);
      }
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        throw new ValidationError('Invalid user ID format', ERROR_CODES.INVALID_OBJECT_ID);
      }

      const notification = await notificationRepository.findById(id);
      if (!notification) {
        throw new NotFoundError('Notification not found', ERROR_CODES.NOTIFICATION_NOT_FOUND);
      }

      if (notification.user_id.toString() !== userId.toString()) {
        throw new ValidationError('Unauthorized to update this notification', ERROR_CODES.UNAUTHORIZED);
      }

      const updated = await notificationRepository.markAsRead(id, userId);
      return updated;
    } catch (error) {
      logger.error(`Error in markNotificationRead service for ID ${id}:`, error);
      throw error;
    }
  }

  /**
   * Mark all notifications as read for a user
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Bulk update result
   */
  async markAllNotificationsRead(userId) {
    try {
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        throw new ValidationError('Invalid user ID format', ERROR_CODES.INVALID_OBJECT_ID);
      }

      const result = await notificationRepository.markAllAsRead(userId);
      return {
        message: 'All notifications marked as read',
        modifiedCount: result.modifiedCount || 0,
      };
    } catch (error) {
      logger.error(`Error in markAllNotificationsRead service for user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Delete a notification
   * @param {string} id - Notification ID
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Delete confirmation message
   */
  async deleteNotification(id, userId) {
    try {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new ValidationError('Invalid notification ID format', ERROR_CODES.INVALID_OBJECT_ID);
      }
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        throw new ValidationError('Invalid user ID format', ERROR_CODES.INVALID_OBJECT_ID);
      }

      const notification = await notificationRepository.findById(id);
      if (!notification) {
        throw new NotFoundError('Notification not found', ERROR_CODES.NOTIFICATION_NOT_FOUND);
      }

      if (notification.user_id.toString() !== userId.toString()) {
        throw new ValidationError('Unauthorized to delete this notification', ERROR_CODES.UNAUTHORIZED);
      }

      await notificationRepository.delete(id, userId);
      return { message: 'Notification deleted successfully' };
    } catch (error) {
      logger.error(`Error in deleteNotification service for ID ${id}:`, error);
      throw error;
    }
  }

  /**
   * Evaluates all active alerts against current product prices and stock statuses
   * @returns {Promise<Object>} Triggered alerts counts
   */
  async checkActivePriceAlerts() {
    try {
      const Alert = mongoose.model('Alert');
      const Notification = mongoose.model('Notification');

      logger.info('Fetching active alerts for matching...');
      const activeAlerts = await Alert.find({ is_active: true })
        .populate('product_id');

      logger.info(`Found ${activeAlerts.length} active alerts to evaluate.`);
      let triggeredCount = 0;

      for (const alert of activeAlerts) {
        const product = alert.product_id;
        if (!product) {
          logger.warn(`Product not found for alert ${alert._id}. Skipping.`);
          continue;
        }

        let shouldTrigger = false;
        let notificationType = 'price_drop';
        let title = 'Alert Triggered';
        let message = '';

        const currentPrice = Number(product.sale_price ?? product.price) || 0;
        const availability = String(product.availability || '').toLowerCase();

        if (alert.alert_type === 'price_drop') {
          const targetPrice = Number(alert.target_price) || 0;
          if (currentPrice > 0 && currentPrice <= targetPrice) {
            shouldTrigger = true;
            notificationType = 'price_drop';
            title = 'Price Drop Alert! 📉';
            message = `Great news! The price of "${product.name}" has dropped to PKR ${currentPrice.toLocaleString()} (your target was PKR ${targetPrice.toLocaleString()}).`;
          }
        } else if (alert.alert_type === 'back_in_stock') {
          const isAvailable = availability === 'in stock' || availability === 'in_stock';
          if (isAvailable) {
            shouldTrigger = true;
            notificationType = 'stock_available';
            title = 'Back in Stock! 🛒';
            message = `Good news! "${product.name}" is now back in stock and available for purchase.`;
          }
        }

        if (shouldTrigger) {
          logger.info(`Triggering alert ${alert._id} for user ${alert.user_id} and product "${product.name}"`);

          const notificationData = {
            user_id: alert.user_id,
            alert_id: alert._id,
            type: notificationType,
            channel: 'push',
            title,
            message,
            data: {
              product_id: product._id.toString(),
              product_name: product.name,
              current_price: currentPrice,
              target_price: alert.target_price || 0,
            },
            sent_at: new Date(),
            delivered: false,
          };

          await Notification.create(notificationData);

          // Update alert to inactive
          alert.is_active = false;
          alert.triggered_at = new Date();
          await alert.save();

          triggeredCount++;
        }
      }

      return { triggeredCount };
    } catch (error) {
      logger.error('Error in checkActivePriceAlerts service:', error);
      throw error;
    }
  }
}

module.exports = new NotificationService();
