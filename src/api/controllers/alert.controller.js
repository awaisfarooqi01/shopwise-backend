/**
 * Alert Controller
 * Handles HTTP requests for alert operations
 */

const alertService = require('../../services/alert/alert.service');
const { successResponse } = require('../../utils/response');
const { logger } = require('../../utils/logger');

class AlertController {
  /**
   * Create new alert
   * POST /api/v1/alerts
   */
  async createAlert(req, res, next) {
    try {
      const userId = req.userId || req.user.id || req.user._id;
      const alert = await alertService.createAlert(userId, req.body);

      logger.info(`Alert created successfully for user ${userId}`);
      return successResponse(res, alert, 'Alert set successfully', 201);
    } catch (error) {
      logger.error('Error in createAlert controller:', error);
      next(error);
    }
  }

  /**
   * Get user's active alerts
   * GET /api/v1/alerts
   */
  async getUserAlerts(req, res, next) {
    try {
      const userId = req.userId || req.user.id || req.user._id;
      const options = {
        page: req.query.page,
        limit: req.query.limit,
      };

      const result = await alertService.getUserAlerts(userId, options);

      logger.info(`Alerts retrieved for user ${userId}`);
      return successResponse(res, result, 'Alerts retrieved successfully');
    } catch (error) {
      logger.error('Error in getUserAlerts controller:', error);
      next(error);
    }
  }

  /**
   * Delete user alert
   * DELETE /api/v1/alerts/:id
   */
  async deleteAlert(req, res, next) {
    try {
      const userId = req.userId || req.user.id || req.user._id;
      const alertId = req.params.id;

      const result = await alertService.deleteAlert(userId, alertId);

      logger.info(`Alert ${alertId} deleted successfully by user ${userId}`);
      return successResponse(res, result, 'Alert removed successfully');
    } catch (error) {
      logger.error('Error in deleteAlert controller:', error);
      next(error);
    }
  }

  /**
   * Check status of alert for product
   * GET /api/v1/alerts/product/:productId
   */
  async checkProductAlert(req, res, next) {
    try {
      const userId = req.userId || req.user.id || req.user._id;
      const productId = req.params.productId;

      const result = await alertService.checkProductAlert(userId, productId);

      logger.info(`Checked alert status of product ${productId} for user ${userId}`);
      return successResponse(res, result, 'Alert status checked successfully');
    } catch (error) {
      logger.error('Error in checkProductAlert controller:', error);
      next(error);
    }
  }
}

module.exports = new AlertController();
