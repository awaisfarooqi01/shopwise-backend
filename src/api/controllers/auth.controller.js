/**
 * Authentication Controller
 * Handles HTTP requests for authentication
 */

const authService = require('../../services/auth/auth.service');
const { successResponse } = require('../../utils/response');
const { logger } = require('../../utils/logger');

class AuthController {
  /**
   * Register new user
   * POST /api/v1/auth/register
   */
  async register(req, res, next) {
    try {
      const result = await authService.register(req.body);

      logger.info(`User registered: ${req.body.email}`);

      return successResponse(
        res,
        result,
        'Registration successful',
        201
      );
    } catch (error) {
      logger.error('Error in register controller:', error);
      next(error);
    }
  }

  /**
   * Login user
   * POST /api/v1/auth/login
   */
  async login(req, res, next) {
    try {
      const { email, password } = req.body;
      const result = await authService.login(email, password);

      logger.info(`User logged in: ${email}`);

      return successResponse(res, result, 'Login successful');
    } catch (error) {
      logger.error('Error in login controller:', error);
      next(error);
    }
  }

  /**
   * Refresh access token
   * POST /api/v1/auth/refresh-token
   */
  async refreshToken(req, res, next) {
    try {
      const { refreshToken } = req.body;
      const tokens = await authService.refreshToken(refreshToken);

      return successResponse(res, { tokens }, 'Token refreshed successfully');
    } catch (error) {
      logger.error('Error in refresh token controller:', error);
      next(error);
    }
  }

  /**
   * Get current user
   * GET /api/v1/auth/me
   */
  async getCurrentUser(req, res, next) {
    try {
      const user = await authService.getCurrentUser(req.userId);

      return successResponse(res, { user }, 'User retrieved successfully');
    } catch (error) {
      logger.error('Error in get current user controller:', error);
      next(error);
    }
  }

  /**
   * Change password
   * PUT /api/v1/auth/change-password
   */
  async changePassword(req, res, next) {
    try {
      const { currentPassword, newPassword } = req.body;
      await authService.changePassword(req.userId, currentPassword, newPassword);

      return successResponse(res, null, 'Password changed successfully');
    } catch (error) {
      logger.error('Error in change password controller:', error);
      next(error);
    }
  }

  /**
   * Logout user
   * POST /api/v1/auth/logout
   */
  async logout(req, res, next) {
    try {
      await authService.logout(req.userId);

      return successResponse(res, null, 'Logged out successfully');
    } catch (error) {
      logger.error('Error in logout controller:', error);
      next(error);
    }
  }

  /**
   * Forgot password
   * POST /api/v1/auth/forgot-password
   */
  async forgotPassword(req, res, next) {
    try {
      const { email } = req.body;
      await authService.forgotPassword(email);

      return successResponse(
        res,
        null,
        'Password reset link sent to your email'
      );
    } catch (error) {
      logger.error('Error in forgot password controller:', error);
      next(error);
    }
  }

  /**
   * Reset password
   * POST /api/v1/auth/reset-password
   */
  async resetPassword(req, res, next) {
    try {
      const { token, password } = req.body;
      await authService.resetPassword(token, password);

      return successResponse(res, null, 'Password reset successfully');
    } catch (error) {
      logger.error('Error in reset password controller:', error);
      next(error);
    }
  }
}

module.exports = new AuthController();
