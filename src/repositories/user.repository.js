/**
 * User Repository
 * Data access layer for User model
 */

const User = require('../models/user.model');
const { NotFoundError } = require('../errors');
const { logger } = require('../utils/logger');

class UserRepository {
  /**
   * Find user by ID
   */
  async findById(userId, selectPassword = false) {
    try {
      const query = User.findById(userId);
      
      if (selectPassword) {
        query.select('+password');
      }

      return await query;
    } catch (error) {
      logger.error('Error finding user by ID:', error);
      throw error;
    }
  }

  /**
   * Find user by email
   */
  async findByEmail(email, selectPassword = false) {
    try {
      const query = User.findOne({ email: email.toLowerCase() });
      
      if (selectPassword) {
        query.select('+password');
      }

      return await query;
    } catch (error) {
      logger.error('Error finding user by email:', error);
      throw error;
    }
  }

  /**
   * Create new user
   */
  async create(userData) {
    try {
      const user = await User.create(userData);
      return user;
    } catch (error) {
      logger.error('Error creating user:', error);
      throw error;
    }
  }

  /**
   * Update user
   */
  async update(userId, updateData) {
    try {
      const user = await User.findByIdAndUpdate(
        userId,
        updateData,
        { new: true, runValidators: true }
      );

      if (!user) {
        throw new NotFoundError('User not found');
      }

      return user;
    } catch (error) {
      logger.error('Error updating user:', error);
      throw error;
    }
  }

  /**
   * Delete user (soft delete)
   */
  async delete(userId) {
    try {
      const user = await User.findByIdAndUpdate(
        userId,
        { is_active: false },
        { new: true }
      );

      if (!user) {
        throw new NotFoundError('User not found');
      }

      return user;
    } catch (error) {
      logger.error('Error deleting user:', error);
      throw error;
    }
  }

  /**
   * Check if email exists
   */
  async emailExists(email) {
    try {
      const user = await User.findOne({ email: email.toLowerCase() });
      return !!user;
    } catch (error) {
      logger.error('Error checking email existence:', error);
      throw error;
    }
  }

  /**
   * Update last login
   */
  async updateLastLogin(userId) {
    try {
      await User.findByIdAndUpdate(userId, { last_login: new Date() });
    } catch (error) {
      logger.error('Error updating last login:', error);
      // Don't throw - this is not critical
    }
  }

  /**
   * Get user with preferences populated
   */
  async findWithPreferences(userId) {
    try {
      return await User.findById(userId)
        .populate('preferences.categories_of_interest');
    } catch (error) {
      logger.error('Error finding user with preferences:', error);
      throw error;
    }
  }
}

module.exports = new UserRepository();
