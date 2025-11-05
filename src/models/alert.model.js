/**
 * Alert Model
 * Price drop and availability alerts for users
 */

const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema(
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
      required: [true, 'Product ID is required'],
      index: true,
    },
    alert_type: {
      type: String,
      required: [true, 'Alert type is required'],
      enum: ['price_drop', 'back_in_stock', 'sale_event'],
    },
    target_price: {
      type: Number,
      min: 0,
    },
    notification_channels: {
      email: {
        type: Boolean,
        default: true,
      },
      sms: {
        type: Boolean,
        default: false,
      },
      push: {
        type: Boolean,
        default: true,
      },
    },
    is_active: {
      type: Boolean,
      default: true,
    },
    triggered_at: {
      type: Date,
    },
  },
  {
    timestamps: true,
    collection: 'alerts',
  }
);

// Indexes
alertSchema.index({ user_id: 1, is_active: 1 });
alertSchema.index({ product_id: 1 });
alertSchema.index({ alert_type: 1 });

module.exports = mongoose.model('Alert', alertSchema);
