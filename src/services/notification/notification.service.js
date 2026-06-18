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
}

module.exports = new NotificationService();
