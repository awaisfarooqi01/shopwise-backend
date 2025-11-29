/**
 * User Profile Controller
 * Handles HTTP requests for user profile operations
 */

const UserService = require('../../services/user/user.service');
const { successResponse } = require('../../utils/response');
const { logger } = require('../../utils/logger');

class UserController {
  constructor() {
    this.userService = new UserService();
  }

  /**
   * Get user profile
   * GET /api/v1/users/profile
   */
  async getUserProfile(req, res, next) {
    try {
      const userId = req.user.id; // From auth middleware

      const user = await this.userService.getUserProfile(userId);

      logger.info(`User profile retrieved for ${userId}`);

      return successResponse(
        res,
        { user },
        'User profile retrieved successfully',
        200
      );
    } catch (error) {
      logger.error('Error in getUserProfile controller:', error);
      next(error);
    }
  }

  /**
   * Update user profile
   * PUT /api/v1/users/profile
   */
  async updateUserProfile(req, res, next) {
    try {
      const userId = req.user.id; // From auth middleware
      const updateData = req.body;

      const user = await this.userService.updateUserProfile(userId, updateData);

      logger.info(`User profile updated for ${userId}`);

      return successResponse(
        res,
        { user },
        'User profile updated successfully',
        200
      );
    } catch (error) {
      logger.error('Error in updateUserProfile controller:', error);
      next(error);
    }
  }

  /**
   * Update user preferences
   * PUT /api/v1/users/preferences
   */
  async updateUserPreferences(req, res, next) {
    try {
      const userId = req.user.id; // From auth middleware
      const { preferences } = req.body;

      const user = await this.userService.updateUserPreferences(
        userId,
        preferences
      );

      logger.info(`User preferences updated for ${userId}`);

      return successResponse(
        res,
        { user },
        'User preferences updated successfully',
        200
      );
    } catch (error) {
      logger.error('Error in updateUserPreferences controller:', error);
      next(error);
    }
  }

  /**
   * Get user activity
   * GET /api/v1/users/activity
   */
  async getUserActivity(req, res, next) {
    try {
      const userId = req.user.id; // From auth middleware
      const { page = 1, limit = 20 } = req.query;

      const result = await this.userService.getUserActivity(userId, {
        page: parseInt(page),
        limit: parseInt(limit),
      });

      logger.info(`User activity retrieved for ${userId}`);

      return successResponse(
        res,
        result,
        'User activity retrieved successfully',
        200
      );
    } catch (error) {
      logger.error('Error in getUserActivity controller:', error);
      next(error);
    }
  }

  /**
   * Deactivate user account
   * DELETE /api/v1/users/account
   */
  async deactivateAccount(req, res, next) {
    try {
      const userId = req.user.id; // From auth middleware

      const user = await this.userService.deactivateAccount(userId);

      logger.info(`User account deactivated for ${userId}`);

      return successResponse(
        res,
        { user },
        'Account deactivated successfully',
        200
      );
    } catch (error) {
      logger.error('Error in deactivateAccount controller:', error);
      next(error);
    }
  }

  /**
   * Get user statistics
   * GET /api/v1/users/stats
   */
  async getUserStats(req, res, next) {
    try {
      const userId = req.user.id; // From auth middleware

      const stats = await this.userService.getUserStats(userId);

      logger.info(`User stats retrieved for ${userId}`);

      return successResponse(
        res,
        { stats },
        'User statistics retrieved successfully',
        200
      );
    } catch (error) {
      logger.error('Error in getUserStats controller:', error);
      next(error);
    }
  }
}

module.exports = new UserController();
