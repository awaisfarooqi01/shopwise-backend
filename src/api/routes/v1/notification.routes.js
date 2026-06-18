/**
 * Notification Routes
 * API routes for user notification operations
 */

const express = require('express');
const notificationController = require('../../controllers/notification.controller');
const { authenticate, validateScraperKey } = require('../../middlewares/auth.middleware');

const router = express.Router();

// Webhook route for scraping workers (requires Scraper API Key)
router.post(
  '/check-alerts',
  validateScraperKey,
  notificationController.triggerAlertCheck.bind(notificationController)
);

// All subsequent user notification routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/v1/notifications
 * @desc    Get user's notifications (paginated)
 * @access  Private
 */
router.get(
  '/',
  notificationController.getUserNotifications.bind(notificationController)
);

/**
 * @route   PUT /api/v1/notifications/read-all
 * @desc    Mark all notifications as read for current user
 * @access  Private
 */
router.put(
  '/read-all',
  notificationController.markAllNotificationsRead.bind(notificationController)
);

/**
 * @route   PUT /api/v1/notifications/:id/read
 * @desc    Mark a notification as read
 * @access  Private
 */
router.put(
  '/:id/read',
  notificationController.markNotificationRead.bind(notificationController)
);

/**
 * @route   DELETE /api/v1/notifications/:id
 * @desc    Delete a notification
 * @access  Private
 */
router.delete(
  '/:id',
  notificationController.deleteNotification.bind(notificationController)
);

module.exports = router;
