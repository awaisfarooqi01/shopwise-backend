/**
 * Notification Model
 * Notification history and delivery tracking
 */

const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    alert_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Alert',
    },
    type: {
      type: String,
      required: [true, 'Notification type is required'],
      enum: ['price_drop', 'stock_available', 'sale_event', 'system'],
    },
    channel: {
      type: String,
      required: [true, 'Channel is required'],
      enum: ['email', 'sms', 'push', 'whatsapp'],
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
    },
    message: {
      type: String,
      required: [true, 'Message is required'],
      trim: true,
    },
    data: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
    },
    sent_at: {
      type: Date,
      required: true,
      default: Date.now,
      index: true,
    },
    delivered: {
      type: Boolean,
      default: false,
    },
    read_at: {
      type: Date,
    },
  },
  {
    timestamps: false,
    collection: 'notifications',
  }
);

// Indexes
notificationSchema.index({ user_id: 1, sent_at: -1 });
notificationSchema.index({ alert_id: 1 });
notificationSchema.index({ delivered: 1 });

module.exports = mongoose.model('Notification', notificationSchema);
