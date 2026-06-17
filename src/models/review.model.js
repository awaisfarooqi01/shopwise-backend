/**
 * Review Model
 * Stores product reviews with sentiment analysis
 */

const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {    product_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Product ID is required'],
    },
    reviewer_name: {
      type: String,
      required: [true, 'Reviewer name is required'],
      trim: true,
    },
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: 0,
      max: 5,
    },
    text: {
      type: String,
      trim: true,
    },
    review_date: {
      type: Date,
      required: true,
      default: Date.now,
      index: true,
    },
    helpful_votes: {
      type: Number,
      default: 0,
      min: 0,
    },
    verified_purchase: {
      type: Boolean,
      default: false,
    },
    images: [String],
    sentiment_analysis: {
      sentiment: {
        type: String,
        enum: ['positive', 'negative', 'neutral'],
      },
      score: {
        type: Number,
        min: -1,
        max: 1,
      },
      keywords: [String],
      primary_negative_reason: {
        type: String,
        enum: ['delivery', 'quality', 'packaging', 'customer_service', 'price', 'other'],
      },
      is_likely_fake: {
        type: Boolean,
        default: false,
      },
      fake_signals: [String],
      analysis_reasoning: {
        type: String,
        trim: true,
      },
      needs_analysis: {
        type: Boolean,
        default: true,
      },
      claimed_by: {
        type: String,
        trim: true,
      },
    },
  },
  {
    timestamps: true,
    collection: 'reviews',
  }
);

// Indexes
reviewSchema.index({ product_id: 1, review_date: -1 });
reviewSchema.index({ rating: 1 });
reviewSchema.index({ verified_purchase: 1 });
reviewSchema.index({ 'sentiment_analysis.sentiment': 1 });
reviewSchema.index({ 'sentiment_analysis.needs_analysis': 1 });

module.exports = mongoose.model('Review', reviewSchema);
