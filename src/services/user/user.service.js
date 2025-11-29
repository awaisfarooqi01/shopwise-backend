/**
 * User Profile Service
 * Business logic for user profile and preference management
 */

const userRepository = require('../../repositories/user.repository');
const { NotFoundError, ValidationError } = require('../../errors');
const { ERROR_CODES } = require('../../constants/error-codes');
const { logger } = require('../../utils/logger');
const mongoose = require('mongoose');

class UserService {
  /**
   * Get user profile by ID
   * @param {string} userId - User ID
   * @returns {Promise<Object>} User profile
   */
  async getUserProfile(userId) {
    try {
      // Validate ObjectId
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        throw new ValidationError(
          'Invalid user ID format',
          ERROR_CODES.VALIDATION_ERROR
        );
      }

      const user = await userRepository.findWithPreferences(userId);

      if (!user) {
        throw new NotFoundError(
          'User not found',
          ERROR_CODES.USER_NOT_FOUND
        );
      }

      if (!user.is_active) {
        throw new NotFoundError(
          'User account is inactive',
          ERROR_CODES.ACCOUNT_SUSPENDED
        );
      }

      logger.info(`Retrieved profile for user ${userId}`);

      return user;
    } catch (error) {
      if (error instanceof ValidationError || error instanceof NotFoundError) {
        throw error;
      }
      logger.error('Error getting user profile:', error);
      throw error;
    }
  }

  /**
   * Update user profile
   * @param {string} userId - User ID
   * @param {Object} updateData - Profile data to update
   * @returns {Promise<Object>} Updated user profile
   */
  async updateUserProfile(userId, updateData) {
    try {
      // Validate ObjectId
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        throw new ValidationError(
          'Invalid user ID format',
          ERROR_CODES.VALIDATION_ERROR
        );
      }

      // Check if user exists
      const existingUser = await userRepository.findById(userId);
      if (!existingUser) {
        throw new NotFoundError(
          'User not found',
          ERROR_CODES.USER_NOT_FOUND
        );
      }

      // Prevent updating sensitive fields
      const allowedFields = ['name', 'phone', 'language_preference'];
      const filteredData = {};

      allowedFields.forEach((field) => {
        if (updateData[field] !== undefined) {
          filteredData[field] = updateData[field];
        }
      });

      // If trying to update email, check if it already exists
      if (updateData.email && updateData.email !== existingUser.email) {
        const emailExists = await userRepository.emailExists(updateData.email);
        if (emailExists) {
          throw new ValidationError(
            'Email already in use',
            ERROR_CODES.EMAIL_ALREADY_EXISTS
          );
        }
        filteredData.email = updateData.email;
      }

      const updatedUser = await userRepository.update(userId, filteredData);

      logger.info(`Updated profile for user ${userId}`);

      return updatedUser;
    } catch (error) {
      if (error instanceof ValidationError || error instanceof NotFoundError) {
        throw error;
      }
      logger.error('Error updating user profile:', error);
      throw error;
    }
  }

  /**
   * Update user preferences
   * @param {string} userId - User ID
   * @param {Object} preferences - User preferences
   * @returns {Promise<Object>} Updated user profile
   */
  async updateUserPreferences(userId, preferences) {
    try {
      // Validate ObjectId
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        throw new ValidationError(
          'Invalid user ID format',
          ERROR_CODES.VALIDATION_ERROR
        );
      }

      // Check if user exists
      const existingUser = await userRepository.findById(userId);
      if (!existingUser) {
        throw new NotFoundError(
          'User not found',
          ERROR_CODES.USER_NOT_FOUND
        );
      }

      // Validate category IDs if provided
      if (preferences.categories_of_interest) {
        const invalidIds = preferences.categories_of_interest.filter(
          (id) => !mongoose.Types.ObjectId.isValid(id)
        );
        if (invalidIds.length > 0) {
          throw new ValidationError(
            'Invalid category ID format in categories_of_interest',
            ERROR_CODES.VALIDATION_ERROR
          );
        }
      }

      // Build preferences update object
      const updateData = { preferences: {} };

      if (preferences.categories_of_interest !== undefined) {
        updateData.preferences.categories_of_interest =
          preferences.categories_of_interest;
      }

      if (preferences.preferred_brands !== undefined) {
        updateData.preferences.preferred_brands = preferences.preferred_brands;
      }

      if (preferences.notification_preferences !== undefined) {
        updateData.preferences.notification_preferences =
          preferences.notification_preferences;
      }

      if (preferences.budget_range !== undefined) {
        updateData.preferences.budget_range = preferences.budget_range;
      }

      // Merge with existing preferences
      const mergedPreferences = {
        ...existingUser.preferences,
        ...updateData.preferences,
      };

      const updatedUser = await userRepository.update(userId, {
        preferences: mergedPreferences,
      });

      logger.info(`Updated preferences for user ${userId}`);

      return updatedUser;
    } catch (error) {
      if (error instanceof ValidationError || error instanceof NotFoundError) {
        throw error;
      }
      logger.error('Error updating user preferences:', error);
      throw error;
    }
  }

  /**
   * Get user activity history
   * @param {string} userId - User ID
   * @param {Object} options - Query options
   * @returns {Promise<Object>} User activity data
   */
  async getUserActivity(userId, options = {}) {
    try {
      // Validate ObjectId
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        throw new ValidationError(
          'Invalid user ID format',
          ERROR_CODES.VALIDATION_ERROR
        );
      }

      const { page = 1, limit = 20 } = options;

      // Check if user exists
      const user = await userRepository.findById(userId);
      if (!user) {
        throw new NotFoundError(
          'User not found',
          ERROR_CODES.USER_NOT_FOUND
        );
      }

      // TODO: This will be implemented when SearchHistory model integration is done
      // For now, return placeholder data
      const activity = {
        searches: [],
        viewedProducts: [],
        alerts: [],
        totalSearches: 0,
        totalViews: 0,
        totalAlerts: 0,
      };

      logger.info(`Retrieved activity for user ${userId}`);

      return {
        activity,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: 0,
          pages: 0,
        },
        message: 'Activity tracking will be available after SearchHistory integration',
      };
    } catch (error) {
      if (error instanceof ValidationError || error instanceof NotFoundError) {
        throw error;
      }
      logger.error('Error getting user activity:', error);
      throw error;
    }
  }

  /**
   * Deactivate user account
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Deactivated user
   */
  async deactivateAccount(userId) {
    try {
      // Validate ObjectId
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        throw new ValidationError(
          'Invalid user ID format',
          ERROR_CODES.VALIDATION_ERROR
        );
      }

      const user = await userRepository.delete(userId);

      logger.info(`Deactivated account for user ${userId}`);

      return user;
    } catch (error) {
      if (error instanceof ValidationError || error instanceof NotFoundError) {
        throw error;
      }
      logger.error('Error deactivating account:', error);
      throw error;
    }
  }

  /**
   * Get user statistics
   * @param {string} userId - User ID
   * @returns {Promise<Object>} User statistics
   */
  async getUserStats(userId) {
    try {
      // Validate ObjectId
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        throw new ValidationError(
          'Invalid user ID format',
          ERROR_CODES.VALIDATION_ERROR
        );
      }

      const user = await userRepository.findById(userId);
      if (!user) {
        throw new NotFoundError(
          'User not found',
          ERROR_CODES.USER_NOT_FOUND
        );
      }

      // TODO: Gather stats from related collections when integrated
      const stats = {
        totalSearches: 0,
        totalAlerts: 0,
        totalNotifications: 0,
        accountAge: Math.floor(
          (new Date() - new Date(user.createdAt)) / (1000 * 60 * 60 * 24)
        ),
        lastLogin: user.last_login || user.createdAt,
        preferredCategories: user.preferences?.categories_of_interest?.length || 0,
        preferredBrands: user.preferences?.preferred_brands?.length || 0,
      };

      logger.info(`Retrieved stats for user ${userId}`);

      return stats;
    } catch (error) {
      if (error instanceof ValidationError || error instanceof NotFoundError) {
        throw error;
      }
      logger.error('Error getting user stats:', error);
      throw error;
    }  }
}

module.exports = UserService;
