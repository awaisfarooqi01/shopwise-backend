/**
 * Authentication Middleware
 * JWT token verification and user authentication
 */

const { verifyAccessToken } = require('../../utils/jwt');
const { UnauthorizedError, ForbiddenError } = require('../../errors');
const User = require('../../models/user.model');
const { logger } = require('../../utils/logger');

/**
 * Authenticate user with JWT token
 */
const authenticate = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('No token provided');
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    // Verify token
    const decoded = verifyAccessToken(token);

    // Get user from database
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      throw new UnauthorizedError('User not found');
    }

    if (!user.is_active) {
      throw new UnauthorizedError('Account is deactivated');
    }

    // Attach user to request
    req.user = user;
    req.userId = user._id;

    next();
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return next(error);
    }
    logger.error('Authentication error:', error);
    next(new UnauthorizedError('Authentication failed'));
  }
};

/**
 * Check if user is verified
 */
const requireVerified = (req, res, next) => {
  if (!req.user) {
    return next(new UnauthorizedError('User not authenticated'));
  }

  if (!req.user.is_verified) {
    return next(new ForbiddenError('Email verification required'));
  }

  next();
};

/**
 * Optional authentication - doesn't fail if no token
 */
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const decoded = verifyAccessToken(token);
      const user = await User.findById(decoded.id).select('-password');

      if (user && user.is_active) {
        req.user = user;
        req.userId = user._id;
      }
    }

    next();
  } catch (error) {
    // Don't fail on optional auth
    logger.debug('Optional auth failed:', error.message);
    next();
  }
};

/**
 * Authorize based on user roles/permissions
 * (Future enhancement - for now just check if authenticated)
 */
const authorize = (roles = []) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    // TODO: Implement role-based authorization when user roles are added
    // For now, just ensure user is authenticated
    // if (roles.length && !roles.includes(req.user.role)) {
    //   return next(new ForbiddenError('Insufficient permissions'));
    // }

    next();
  };
};

/**
 * Validate scraper api key webhook token
 */
const validateScraperKey = (req, res, next) => {
  try {
    const apiKey = req.headers['x-scraper-api-key'];
    const expectedKey = process.env.SCRAPER_API_KEY || 'shopwise_scraper_secret_key_2026';
    
    if (!apiKey || apiKey !== expectedKey) {
      throw new UnauthorizedError('Invalid or missing Scraper API Key');
    }
    
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  authenticate,
  requireVerified,
  optionalAuth,
  authorize,
  validateScraperKey,
};
