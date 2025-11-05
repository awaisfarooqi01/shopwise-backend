/**
 * Product Model
 * Main collection storing product information from various e-commerce platforms
 */

const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {    platform_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Platform',
      required: [true, 'Platform ID is required'],
    },
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
    },
    brand: {
      type: String,
      trim: true,
    },
    category_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
    },
    category_name: {
      type: String,
      trim: true,
    },
    subcategory_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
    },
    subcategory_name: {
      type: String,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    variants: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
    },
    specifications: {
      type: Map,
      of: String,
    },    media: {
      images: [
        {
          url: { type: String },
          type: { type: String },
          alt_text: { type: String },
        },
      ],
      videos: [
        {
          url: { type: String },
          thumbnail: { type: String },
          duration: { type: Number },
        },
      ],
    },
    availability: {
      type: String,
      enum: ['in_stock', 'out_of_stock', 'limited', 'pre_order'],
      default: 'in_stock',
    },
    platform_name: {
      type: String,
      trim: true,
    },
    original_url: {
      type: String,
      required: [true, 'Original URL is required'],
      trim: true,
    },    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: 0,
    },
    average_rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    review_count: {
      type: Number,
      default: 0,
      min: 0,
    },
    positive_percent: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    sale_percentage: {
      type: Number,
      min: 0,
      max: 100,
    },
    sale_duration_days: {
      type: Number,
    },
    sale_price: {
      type: Number,
      min: 0,
    },
    currency: {
      type: String,
      default: 'PKR',
      enum: ['PKR', 'USD', 'EUR'],
    },
    condition: {
      type: String,
      enum: ['new', 'used', 'refurbished'],
      default: 'new',
    },
    shipping_cost: {
      type: Number,
      default: 0,
      min: 0,
    },
    delivery_time: {
      type: String,
      trim: true,
    },
    is_active: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: 'products',
  }
);

// Indexes
productSchema.index({ platform_id: 1 });
productSchema.index({ category_id: 1 });
productSchema.index({ name: 'text', brand: 'text', description: 'text' });
productSchema.index({ price: 1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ average_rating: -1 });

module.exports = mongoose.model('Product', productSchema);
