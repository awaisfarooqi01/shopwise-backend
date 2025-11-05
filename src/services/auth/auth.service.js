/**
 * Authentication Service
 * Business logic for user authentication
 */

const userRepository = require('../../repositories/user.repository');
const { generateTokens, verifyRefreshToken } = require('../../utils/jwt');
const {
  ConflictError,
  AuthenticationError,
  NotFoundError,
} = require('../../errors');
const { ERROR_CODES } = require('../../constants/error-codes');
const { logger } = require('../../utils/logger');

class AuthService {  /**
   * Register new user
   */
  async register(userData) {
    try {
      const { email, password, name, phone, language_preference } = userData;

      // Check if user already exists
      const existingUser = await userRepository.findByEmail(email);
      if (existingUser) {
        throw new ConflictError('Email already registered', ERROR_CODES.EMAIL_ALREADY_EXISTS);
      }

      // Create user
      const user = await userRepository.create({
        email,
        password,
        name,
        phone,
        language_preference: language_preference || 'en',
        is_verified: false, // Email verification will be added later
        is_active: true,
      });

      // Generate tokens
      const tokens = generateTokens(user);

      // Update last login
      await userRepository.updateLastLogin(user._id);

      logger.info(`User registered successfully: ${email}`);

      return {
        user: {
          id: user._id,
          email: user.email,
          name: user.name,
          phone: user.phone,
          language_preference: user.language_preference,
          is_verified: user.is_verified,
        },
        tokens,
      };
    } catch (error) {
      logger.error('Error in register service:', error);
      throw error;
    }
  }

  /**
   * Login user
   */
  async login(email, password) {
    try {
      // Find user with password
      const user = await userRepository.findByEmail(email, true);

      if (!user) {
        throw new AuthenticationError('Invalid email or password', ERROR_CODES.INVALID_CREDENTIALS);
      }

      // Check if account is active
      if (!user.is_active) {
        throw new AuthenticationError('Account is deactivated', ERROR_CODES.ACCOUNT_SUSPENDED);
      }

      // Verify password
      const isPasswordValid = await user.comparePassword(password);
      if (!isPasswordValid) {
        throw new AuthenticationError('Invalid email or password', ERROR_CODES.INVALID_CREDENTIALS);
      }

      // Generate tokens
      const tokens = generateTokens(user);

      // Update last login
      await userRepository.updateLastLogin(user._id);

      logger.info(`User logged in successfully: ${email}`);

      return {
        user: {
          id: user._id,
          email: user.email,
          name: user.name,
          phone: user.phone,
          language_preference: user.language_preference,
          is_verified: user.is_verified,
        },
        tokens,
      };
    } catch (error) {
      logger.error('Error in login service:', error);
      throw error;
    }
  }

  /**
   * Refresh access token
   */
  async refreshToken(refreshToken) {
    try {
      // Verify refresh token
      const decoded = verifyRefreshToken(refreshToken);

      // Get user
      const user = await userRepository.findById(decoded.id);
      if (!user) {
        throw new AuthenticationError('User not found', ERROR_CODES.REFRESH_TOKEN_INVALID);
      }

      if (!user.is_active) {
        throw new AuthenticationError('Account is deactivated', ERROR_CODES.ACCOUNT_SUSPENDED);
      }

      // Generate new tokens
      const tokens = generateTokens(user);

      logger.info(`Token refreshed for user: ${user.email}`);

      return tokens;
    } catch (error) {
      logger.error('Error in refresh token service:', error);
      throw error;
    }
  }

  /**
   * Get current user profile
   */
  async getCurrentUser(userId) {
    try {
      const user = await userRepository.findById(userId);

      if (!user) {
        throw new NotFoundError('User not found', ERROR_CODES.USER_NOT_FOUND);
      }

      return {
        id: user._id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        language_preference: user.language_preference,
        is_verified: user.is_verified,
        preferences: user.preferences,
        createdAt: user.createdAt,
        last_login: user.last_login,
      };
    } catch (error) {
      logger.error('Error getting current user:', error);
      throw error;
    }
  }

  /**
   * Change password
   */
  async changePassword(userId, currentPassword, newPassword) {
    try {
      // Get user with password
      const user = await userRepository.findById(userId, true);

      if (!user) {
        throw new NotFoundError('User not found', ERROR_CODES.USER_NOT_FOUND);
      }

      // Verify current password
      const isPasswordValid = await user.comparePassword(currentPassword);
      if (!isPasswordValid) {
        throw new AuthenticationError('Current password is incorrect', ERROR_CODES.INVALID_CREDENTIALS);
      }

      // Update password
      user.password = newPassword;
      await user.save();

      logger.info(`Password changed for user: ${user.email}`);

      return { message: 'Password changed successfully' };
    } catch (error) {
      logger.error('Error changing password:', error);
      throw error;
    }
  }

  /**
   * Logout (placeholder for token blacklisting)
   */
  async logout(userId) {
    try {
      // TODO: Implement token blacklisting with Redis
      // For now, just log the action
      logger.info(`User logged out: ${userId}`);

      return { message: 'Logged out successfully' };
    } catch (error) {
      logger.error('Error in logout service:', error);
      throw error;
    }
  }

  /**
   * Forgot password - Generate reset token
   */
  async forgotPassword(email) {
    try {
      const user = await userRepository.findByEmail(email);

      if (!user) {
        // Don't reveal if email exists for security
        logger.warn(`Password reset requested for non-existent email: ${email}`);
        return { message: 'If email exists, password reset link has been sent' };
      }

      // TODO: Implement password reset token generation and email sending
      // For now, just log the action
      logger.info(`Password reset requested for: ${email}`);

      // In production:
      // 1. Generate reset token (crypto.randomBytes)
      // 2. Save token hash to user document with expiry (15 minutes)
      // 3. Send email with reset link containing token
      // 4. Return success message

      return { message: 'If email exists, password reset link has been sent' };
    } catch (error) {
      logger.error('Error in forgot password service:', error);
      throw error;
    }
  }

  /**
   * Reset password - Verify token and update password
   */
  async resetPassword(token, newPassword) {
    try {
      // TODO: Implement password reset token verification
      // For now, throw error as feature is not fully implemented
      logger.warn('Password reset attempted but feature not fully implemented');

      // In production:
      // 1. Hash the provided token
      // 2. Find user with matching reset token hash
      // 3. Verify token hasn't expired
      // 4. Update user password
      // 5. Clear reset token from user document
      // 6. Optionally send confirmation email

      throw new Error('Password reset feature is under development. Please contact support.');

      // Example implementation:
      // const user = await userRepository.findByResetToken(hashedToken);
      // if (!user || user.resetTokenExpiry < Date.now()) {
      //   throw new UnauthorizedError('Invalid or expired reset token');
      // }
      // user.password = newPassword;
      // user.resetPasswordToken = undefined;
      // user.resetTokenExpiry = undefined;
      // await user.save();
      // return { message: 'Password reset successfully' };
    } catch (error) {
      logger.error('Error in reset password service:', error);
      throw error;
    }
  }
}

module.exports = new AuthService();
