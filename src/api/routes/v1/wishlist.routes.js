/**
 * Wishlist Routes
 * API routes for user favorites (wishlist) operations
 */

const express = require('express');
const wishlistController = require('../../controllers/wishlist.controller');
const { validate } = require('../../middlewares/validate.middleware');
const { authenticate } = require('../../middlewares/auth.middleware');
const {
  toggleWishlistSchema,
  getWishlistSchema,
  checkWishlistSchema,
} = require('../../validations/wishlist.validation');

const router = express.Router();

// All wishlist routes require authentication
router.use(authenticate);

/**
 * @route   POST /api/v1/wishlist
 * @desc    Toggle product in user's wishlist (add if doesn't exist, remove if exists)
 * @access  Private
 */
router.post(
  '/',
  validate(toggleWishlistSchema),
  wishlistController.toggleWishlist.bind(wishlistController)
);

/**
 * @route   DELETE /api/v1/wishlist/:productId
 * @desc    Remove product from user's wishlist directly
 * @access  Private
 */
router.delete(
  '/:productId',
  wishlistController.removeFromWishlist.bind(wishlistController)
);

/**
 * @route   GET /api/v1/wishlist
 * @desc    Get current user's wishlist (favorites)
 * @access  Private
 */
router.get(
  '/',
  validate(getWishlistSchema),
  wishlistController.getWishlist.bind(wishlistController)
);

/**
 * @route   GET /api/v1/wishlist/check/:productId
 * @desc    Check if product is in user's wishlist
 * @access  Private
 */
router.get(
  '/check/:productId',
  wishlistController.checkWishlist.bind(wishlistController)
);

module.exports = router;
