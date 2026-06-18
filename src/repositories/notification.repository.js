/**
 * Notification Repository
 * Data access layer for notification operations
 */

const Notification = require('../models/notification.model');
const { logger } = require('../utils/logger');

class NotificationRepository {
  async create(notificationData) {
    try {
      const notification = await Notification.create(notificationData);
      return notification;
    } catch (error) {
      logger.error('Error creating notification:', error);
      throw error;
    }
  }

  async findById(id) {
    try {
      const notification = await Notification.findById(id).lean();
      return notification;
    } catch (error) {
      logger.error(`Error finding notification by ID ${id}:`, error);
      throw error;
    }
  }

  async findByUserId(userId, options = {}) {
    try {
      const { page = 1, limit = 20 } = options;
      const skip = (page - 1) * limit;

      const [notifications, total] = await Promise.all([
        Notification.find({ user_id: userId })
          .sort({ sent_at: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        Notification.countDocuments({ user_id: userId }),
      ]);

      const unreadCount = await Notification.countDocuments({ user_id: userId, delivered: false });

      return {
        notifications,
        unreadCount,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      logger.error('Error finding notifications by user ID:', error);
      throw error;
    }
  }

  async update(id, updateData) {
    try {
      const notification = await Notification.findByIdAndUpdate(id, updateData, { new: true });
      return notification;
    } catch (error) {
      logger.error(`Error updating notification ${id}:`, error);
      throw error;
    }
  }

  async markAsRead(id, userId) {
    try {
      const notification = await Notification.findOneAndUpdate(
        { _id: id, user_id: userId },
        { delivered: true, read_at: new Date() },
        { new: true }
      );
      return notification;
    } catch (error) {
      logger.error(`Error marking notification ${id} as read:`, error);
      throw error;
    }
  }

  async markAllAsRead(userId) {
    try {
      const result = await Notification.updateMany(
        { user_id: userId, delivered: false },
        { delivered: true, read_at: new Date() }
      );
      return result;
    } catch (error) {
      logger.error(`Error marking all notifications as read for user ${userId}:`, error);
      throw error;
    }
  }

  async delete(id, userId) {
    try {
      const result = await Notification.deleteOne({ _id: id, user_id: userId });
      return result;
    } catch (error) {
      logger.error(`Error deleting notification ${id}:`, error);
      throw error;
    }
  }
}

module.exports = new NotificationRepository();
