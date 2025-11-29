/**
 * Review Routes
 * Routes for review operations
 */

const express = require('express');
const router = express.Router();
const reviewController = require('../../controllers/review.controller');
const { validate } = require('../../middlewares/validate.middleware');
const {
  getReviewByIdSchema,
  markReviewAsHelpfulSchema,
} = require('../../validations/review.validation');

/**
 * @route   GET /api/v1/reviews/:id
 * @desc    Get review by ID
 * @access  Public
 */
router.get(
  '/:id',
  validate(getReviewByIdSchema),
  reviewController.getReviewById.bind(reviewController)
);

/**
 * @route   POST /api/v1/reviews/:id/helpful
 * @desc    Mark review as helpful
 * @access  Public
 */
router.post(
  '/:id/helpful',
  validate(markReviewAsHelpfulSchema),
  reviewController.markReviewAsHelpful.bind(reviewController)
);

module.exports = router;
