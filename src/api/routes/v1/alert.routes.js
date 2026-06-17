/**
 * Alert Routes
 * API routes for price drop and availability alert operations
 */

const express = require('express');
const alertController = require('../../controllers/alert.controller');
const { validate } = require('../../middlewares/validate.middleware');
const { authenticate } = require('../../middlewares/auth.middleware');
const {
  createAlertSchema,
  getAlertsSchema,
  deleteAlertSchema,
} = require('../../validations/alert.validation');

const router = express.Router();

// All alert routes require authentication
router.use(authenticate);

/**
 * @route   POST /api/v1/alerts
 * @desc    Create new price or stock alert
 * @access  Private
 */
router.post(
  '/',
  validate(createAlertSchema),
  alertController.createAlert.bind(alertController)
);

/**
 * @route   GET /api/v1/alerts
 * @desc    Get current user's active alerts
 * @access  Private
 */
router.get(
  '/',
  validate(getAlertsSchema),
  alertController.getUserAlerts.bind(alertController)
);

/**
 * @route   DELETE /api/v1/alerts/:id
 * @desc    Delete/Deactivate user alert
 * @access  Private
 */
router.delete(
  '/:id',
  validate(deleteAlertSchema),
  alertController.deleteAlert.bind(alertController)
);

/**
 * @route   GET /api/v1/alerts/product/:productId
 * @desc    Check alert status of specific product
 * @access  Private
 */
router.get(
  '/product/:productId',
  alertController.checkProductAlert.bind(alertController)
);

module.exports = router;
