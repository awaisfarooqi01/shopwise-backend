/**
 * Notification Controller
 * Handles HTTP requests for notification operations
 */

const notificationService = require('../../services/notification/notification.service');
const { successResponse } = require('../../utils/response');
const { logger } = require('../../utils/logger');

class NotificationController {
  /**
   * Get user's notifications
   * GET /api/v1/notifications
   */
  async getUserNotifications(req, res, next) {
    try {
      const userId = req.userId || req.user?.id || req.user?._id;
      const options = {
        page: req.query.page,
        limit: req.query.limit,
      };

      const result = await notificationService.getUserNotifications(userId, options);

      logger.info(`Notifications retrieved for user ${userId}`);
      return successResponse(res, result, 'Notifications retrieved successfully');
    } catch (error) {
      logger.error('Error in getUserNotifications controller:', error);
      next(error);
    }
  }

  /**
   * Mark a notification as read
   * PUT /api/v1/notifications/:id/read
   */
  async markNotificationRead(req, res, next) {
    try {
      const userId = req.userId || req.user?.id || req.user?._id;
      const id = req.params.id;

      const result = await notificationService.markNotificationRead(id, userId);

      logger.info(`Notification ${id} marked as read by user ${userId}`);
      return successResponse(res, result, 'Notification marked as read successfully');
    } catch (error) {
      logger.error('Error in markNotificationRead controller:', error);
      next(error);
    }
  }

  /**
   * Mark all notifications as read for a user
   * PUT /api/v1/notifications/read-all
   */
  async markAllNotificationsRead(req, res, next) {
    try {
      const userId = req.userId || req.user?.id || req.user?._id;

      const result = await notificationService.markAllNotificationsRead(userId);

      logger.info(`All notifications marked as read for user ${userId}`);
      return successResponse(res, result, 'All notifications marked as read successfully');
    } catch (error) {
      logger.error('Error in markAllNotificationsRead controller:', error);
      next(error);
    }
  }

  /**
   * Delete a notification
   * DELETE /api/v1/notifications/:id
   */
  async deleteNotification(req, res, next) {
    try {
      const userId = req.userId || req.user?.id || req.user?._id;
      const id = req.params.id;

      const result = await notificationService.deleteNotification(id, userId);

      logger.info(`Notification ${id} deleted by user ${userId}`);
      return successResponse(res, result, 'Notification deleted successfully');
    } catch (error) {
      logger.error('Error in deleteNotification controller:', error);
      next(error);
    }
  }

  /**
   * Scraper Webhook: Trigger active price alert matching checks
   * POST /api/v1/notifications/check-alerts
   */
  async triggerAlertCheck(req, res, next) {
    try {
      const result = await notificationService.checkActivePriceAlerts();
      logger.info('Price drop alerts check completed via API webhook trigger');
      return successResponse(res, result, 'Price drop alerts check completed successfully');
    } catch (error) {
      logger.error('Error in triggerAlertCheck controller:', error);
      next(error);
    }
  }
}

module.exports = new NotificationController();
