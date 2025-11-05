/**
 * Search History Model
 * Tracks user search queries for analytics and personalization
 */

const mongoose = require('mongoose');

const searchHistorySchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    product_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
    },
    query: {
      type: String,
      required: [true, 'Search query is required'],
      trim: true,
      index: true,
    },
    filters: {
      category_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
      },
      category_name: String,
      brand: String,
      min_price: Number,
      max_price: Number,
      results_count: Number,
    },
    clicked_products: [
      {
        product_id: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Product',
        },
        position: Number,
        timestamp: Date,
      },
    ],
    timestamp: {
      type: Date,
      required: true,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: false,
    collection: 'search_history',
  }
);

// Indexes
searchHistorySchema.index({ user_id: 1, timestamp: -1 });
searchHistorySchema.index({ query: 'text' });

module.exports = mongoose.model('SearchHistory', searchHistorySchema);
