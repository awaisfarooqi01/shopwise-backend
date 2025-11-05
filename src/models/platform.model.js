/**
 * Platform Model
 * Represents e-commerce platforms (Daraz, PriceOye, etc.)
 */

const mongoose = require('mongoose');

const platformSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Platform name is required'],
      unique: true,
      trim: true,
    },
    domain: {
      type: String,
      required: [true, 'Domain is required'],
      unique: true,
      trim: true,
    },
    base_url: {
      type: String,
      required: [true, 'Base URL is required'],
      trim: true,
    },
    logo_url: {
      type: String,
      trim: true,
    },
    scraping_config: {
      selectors: {
        type: Map,
        of: String,
      },
      rate_limit: {
        type: Number,
        default: 60,
      },
      last_scraped: {
        type: Date,
      },
    },
    is_active: {
      type: Boolean,
      default: true,
    },
  },  {
    timestamps: true,
    collection: 'platforms',
  }
);

module.exports = mongoose.model('Platform', platformSchema);
