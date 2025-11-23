/**
 * Category Mapping Model
 * Maps platform-specific categories to our standardized category structure
 */

const mongoose = require('mongoose');

const categoryMappingSchema = new mongoose.Schema(
  {
    platform_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Platform',
      required: [true, 'Platform ID is required'],
      index: true,
    },
    platform_category: {
      type: String,
      required: [true, 'Platform category is required'],
      trim: true,
    },
    platform_category_path: {
      type: String,
      trim: true,
    },
    our_category_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Our category ID is required'],
    },
    our_subcategory_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
    },
    mapping_type: {
      type: String,
      enum: ['manual', 'auto', 'rule', 'fuzzy', 'ml'],
      default: 'auto',
    },
    confidence: {
      type: Number,
      min: 0,
      max: 1,
      default: 1,
    },
    is_verified: {
      type: Boolean,
      default: false,
    },
    verified_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    verified_at: {
      type: Date,
    },
    usage_count: {
      type: Number,
      default: 0,
      min: 0,
    },
    last_used: {
      type: Date,
    },
    notes: {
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
    collection: 'category_mappings',
  }
);

// Compound unique index to prevent duplicate mappings
categoryMappingSchema.index(
  { platform_id: 1, platform_category: 1 },
  { unique: true }
);

// Index for fast lookups
categoryMappingSchema.index({ our_category_id: 1 });
categoryMappingSchema.index({ our_subcategory_id: 1 });
categoryMappingSchema.index({ is_verified: 1, is_active: 1 });
categoryMappingSchema.index({ confidence: -1 });
categoryMappingSchema.index({ usage_count: -1 });

// Virtual for platform
categoryMappingSchema.virtual('platform', {
  ref: 'Platform',
  localField: 'platform_id',
  foreignField: '_id',
  justOne: true,
});

// Virtual for category
categoryMappingSchema.virtual('category', {
  ref: 'Category',
  localField: 'our_category_id',
  foreignField: '_id',
  justOne: true,
});

// Virtual for subcategory
categoryMappingSchema.virtual('subcategory', {
  ref: 'Category',
  localField: 'our_subcategory_id',
  foreignField: '_id',
  justOne: true,
});

// Method to increment usage count
categoryMappingSchema.methods.incrementUsage = async function () {
  this.usage_count += 1;
  this.last_used = new Date();
  await this.save();
};

// Method to verify mapping
categoryMappingSchema.methods.verify = async function (userId) {
  this.is_verified = true;
  this.verified_by = userId;
  this.verified_at = new Date();
  this.confidence = 1.0;
  await this.save();
};

// Static method to find mapping
categoryMappingSchema.statics.findMapping = async function (
  platformId,
  platformCategory
) {
  const mapping = await this.findOne({
    platform_id: platformId,
    platform_category: platformCategory,
    is_active: true,
  })
    .populate('our_category_id', 'name')
    .populate('our_subcategory_id', 'name');
  if (mapping) {
    // Increment usage count asynchronously (don't wait)
    mapping.incrementUsage().catch(() => {
      // Silently fail - usage count is not critical
    });
  }

  return mapping;
};

// Static method to get unmapped categories
categoryMappingSchema.statics.getUnmappedForPlatform = async function (
  platformId
) {
  // This would be called by a background job
  // to find products with categories not in mappings
  const Product = mongoose.model('Product');

  const unmappedProducts = await Product.aggregate([
    {
      $match: {
        platform_id: mongoose.Types.ObjectId(platformId),
        'platform_metadata.original_category': { $exists: true },
      },
    },
    {
      $group: {
        _id: '$platform_metadata.original_category',
        count: { $sum: 1 },
        sample_product: { $first: '$name' },
      },
    },
    {
      $lookup: {
        from: 'category_mappings',
        let: { category: '$_id' },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ['$platform_id', platformId] },
                  { $eq: ['$platform_category', '$$category'] },
                ],
              },
            },
          },
        ],
        as: 'mapping',
      },
    },
    {
      $match: {
        mapping: { $size: 0 }, // No mapping exists
      },
    },
    {
      $project: {
        platform_category: '$_id',
        product_count: '$count',
        sample_product: 1,
        _id: 0,
      },
    },
    {
      $sort: { product_count: -1 },
    },
  ]);

  return unmappedProducts;
};

module.exports = mongoose.model('CategoryMapping', categoryMappingSchema);
