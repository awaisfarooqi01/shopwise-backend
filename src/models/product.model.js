/**
 * Product Model
 * Main collection storing product information from various e-commerce platforms
 */

const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    platform_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Platform",
      required: [true, "Platform ID is required"],
    },
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
    },
    brand_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Brand",
    },
    brand: {
      type: String,
      trim: true,
    },
    category_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
    },
    category_name: {
      type: String,
      trim: true,
    },
    subcategory_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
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
    },
    media: {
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
      enum: ["in_stock", "out_of_stock", "limited", "pre_order"],
      default: "in_stock",
    },
    platform_name: {
      type: String,
      trim: true,
    },
    original_url: {
      type: String,
      required: [true, "Original URL is required"],
      trim: true,
    },
    price: {
      type: Number,
      required: [true, "Price is required"],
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
    fake_percent: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    seller_trust_score: {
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
      default: "PKR",
      enum: ["PKR", "USD", "EUR"],
    },
    condition: {
      type: String,
      enum: ["new", "used", "refurbished"],
      default: "new",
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
    platform_metadata: {
      original_category: {
        type: String,
        trim: true,
      },
      original_category_path: {
        type: String,
        trim: true,
      },
      original_brand: {
        type: String,
        trim: true,
      },
      original_subcategory: {
        type: String,
        trim: true,
      },
    },
    mapping_metadata: {
      category_confidence: {
        type: Number,
        min: 0,
        max: 1,
      },
      brand_confidence: {
        type: Number,
        min: 0,
        max: 1,
      },
      category_source: {
        type: String,
        enum: ["manual", "auto", "rule", "fuzzy", "database_verified"],
      },
      brand_source: {
        type: String,
        enum: [
          "exact_match",
          "case_insensitive",
          "fuzzy_match",
          "auto_created",
        ],
      },
      needs_review: {
        type: Boolean,
        default: false,
      },
    },
    is_active: {
      type: Boolean,
      default: true,
    },

    /**
     * Precomputed criteria for MCDM ranking engine (TOPSIS/CRITIC).
     * Computed offline via batch job and stored for fast read-time ranking.
     */
    computed_scores: {
      totalCost: { type: Number, default: null },
      qualityIndex: { type: Number, default: null },
      trust: { type: Number, default: null },
      convenience: { type: Number, default: null },
      lastComputedAt: { type: Date, default: null },
    },

    /**
     * Aggregated sentiment analysis summary.
     * Updated by the sentiment analysis batch job after all reviews for
     * this product have been analyzed.
     */
    sentiment_summary: {
      total_analyzed: { type: Number, default: 0 },
      positive_count: { type: Number, default: 0 },
      negative_count: { type: Number, default: 0 },
      neutral_count: { type: Number, default: 0 },
      fake_count: { type: Number, default: 0 },
      average_sentiment_score: { type: Number, default: 0 },
      top_keywords: [String],
      top_complaints: [String],
      last_analyzed_at: { type: Date },
    },
    vector_embeddings: {
      type: [Number],
      required: false,
    },
  },
  {
    timestamps: true,
    collection: "products",
  }
);

// Indexes
productSchema.index({ platform_id: 1 });
productSchema.index({ brand_id: 1 });
productSchema.index({ category_id: 1 });
productSchema.index({ name: "text", brand: "text", description: "text" });
productSchema.index({ price: 1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ average_rating: -1 });
productSchema.index({ "mapping_metadata.needs_review": 1 });

// MCDM ranking indexes (read-optimized)
productSchema.index({ "computed_scores.qualityIndex": -1 });
productSchema.index({ "computed_scores.totalCost": 1 });

// Virtuals
productSchema.virtual("brandInfo", {
  ref: "Brand",
  localField: "brand_id",
  foreignField: "_id",
  justOne: true,
});

module.exports = mongoose.model("Product", productSchema);
