/**
 * Category Model
 * Hierarchical category structure for products
 */

const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
  {    name: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
    },
    parent_category_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      default: null,
    },
    level: {
      type: Number,
      required: true,
      default: 0,
    },
    path: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
      },
    ],
    icon: {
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
    collection: 'categories',
  }
);

// Indexes
categorySchema.index({ name: 1 });
categorySchema.index({ parent_category_id: 1 });
categorySchema.index({ level: 1 });

// Virtual for children
categorySchema.virtual('children', {
  ref: 'Category',
  localField: '_id',
  foreignField: 'parent_category_id',
});

module.exports = mongoose.model('Category', categorySchema);
