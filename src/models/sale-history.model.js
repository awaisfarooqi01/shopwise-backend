/**
 * Sale History Model
 * Tracks historical price changes and sales for products
 */

const mongoose = require('mongoose');

const saleHistorySchema = new mongoose.Schema(
  {
    product_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Product ID is required'],
      index: true,
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: 0,
    },
    timestamp: {
      type: Date,
      required: true,
      default: Date.now,
      index: true,
    },
    event_name: {
      type: String,
      trim: true,
    },
    sale_percentage: {
      type: Number,
      min: 0,
      max: 100,
    },
    sale_duration_days: {
      type: Number,
      min: 0,
    },
  },
  {
    timestamps: false,
    collection: 'sale_history',
  }
);

// Compound indexes
saleHistorySchema.index({ product_id: 1, timestamp: -1 });
saleHistorySchema.index({ event_name: 1 });

module.exports = mongoose.model('SaleHistory', saleHistorySchema);
