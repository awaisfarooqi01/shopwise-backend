/**
 * Brand Model
 * Canonical brand information for product normalization across platforms
 */

const mongoose = require('mongoose');

const brandSchema = new mongoose.Schema(
  {    name: {
      type: String,
      required: [true, 'Brand name is required'],
      unique: true,
      trim: true,
    },
    normalized_name: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    aliases: [
      {
        type: String,
        trim: true,
      },
    ],
    logo_url: {
      type: String,
      trim: true,
    },
    website: {
      type: String,
      trim: true,
    },
    country: {
      type: String,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    is_verified: {
      type: Boolean,
      default: false,
    },
    product_count: {
      type: Number,
      default: 0,
      min: 0,
    },
    popularity_score: {
      type: Number,
      default: 0,
      min: 0,
    },
    is_active: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: 'brands',
  }
);

// Indexes for performance
brandSchema.index({ name: 'text' }); // Full-text search
brandSchema.index({ normalized_name: 1 });
brandSchema.index({ aliases: 1 });
brandSchema.index({ product_count: -1 }); // For popular brands
brandSchema.index({ popularity_score: -1 });
brandSchema.index({ is_verified: 1, is_active: 1 });

// Virtual for products
brandSchema.virtual('products', {
  ref: 'Product',
  localField: '_id',
  foreignField: 'brand_id',
});

// Method to add alias
brandSchema.methods.addAlias = async function (alias) {
  if (!this.aliases.includes(alias) && alias !== this.name) {
    this.aliases.push(alias);
    await this.save();
  }
};

// Method to increment product count
brandSchema.methods.incrementProductCount = async function () {
  this.product_count += 1;
  await this.save();
};

// Method to decrement product count
brandSchema.methods.decrementProductCount = async function () {
  if (this.product_count > 0) {
    this.product_count -= 1;
    await this.save();
  }
};

// Static method to find by name or alias
brandSchema.statics.findByNameOrAlias = async function (name) {
  const normalized = name.toLowerCase().trim();
  return this.findOne({
    $or: [
      { name: name },
      { normalized_name: normalized },
      { aliases: name },
      { aliases: { $regex: new RegExp(`^${name}$`, 'i') } },
    ],
  });
};

// Static method to search brands
brandSchema.statics.searchBrands = async function (query, limit = 10) {
  return this.find(
    { $text: { $search: query } },
    { score: { $meta: 'textScore' } }
  )
    .sort({ score: { $meta: 'textScore' } })
    .limit(limit);
};

module.exports = mongoose.model('Brand', brandSchema);
