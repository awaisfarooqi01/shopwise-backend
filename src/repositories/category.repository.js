/**
 * Category Repository
 * Handles database operations for categories
 */

const mongoose = require('mongoose');
const Category = require('../models/category.model');
const { DatabaseError } = require('../errors');
const { ERROR_CODES } = require('../constants/error-codes');
const { logger } = require('../utils/logger');

class CategoryRepository {
  /**
   * Find all categories
   * @param {boolean} hierarchical - Return hierarchical structure
   * @returns {Promise<Array>} Categories array
   */
  async findAll(hierarchical = false) {
    try {
      if (hierarchical) {
        // Get root categories (level 0)
        const rootCategories = await Category.find({ 
          level: 0, 
          is_active: true 
        })
          .sort({ name: 1 })
          .lean();

        // Populate children recursively
        const categoriesWithChildren = await Promise.all(
          rootCategories.map(category => this._populateChildren(category))
        );

        return categoriesWithChildren;
      } else {
        // Return flat list
        return await Category.find({ is_active: true })
          .populate('parent_category_id', 'name icon level')
          .sort({ level: 1, name: 1 })
          .lean();
      }
    } catch (error) {
      logger.error('Error finding all categories:', error);
      throw new DatabaseError(
        'Error retrieving categories',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Find category by ID
   * @param {string} categoryId - Category ID
   * @param {boolean} includeInactive - Include inactive categories
   * @returns {Promise<Object>} Category object
   */
  async findById(categoryId, includeInactive = false) {
    try {
      const query = { _id: categoryId };
      if (!includeInactive) {
        query.is_active = true;
      }

      return await Category.findOne(query)
        .populate('parent_category_id', 'name icon level')
        .populate({
          path: 'path',
          select: 'name icon level'
        })
        .lean();
    } catch (error) {
      logger.error('Error finding category by ID:', error);
      throw new DatabaseError(
        'Error retrieving category',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Find subcategories of a category
   * @param {string} categoryId - Parent category ID
   * @returns {Promise<Array>} Subcategories array
   */
  async findSubcategories(categoryId) {
    try {
      return await Category.find({
        parent_category_id: categoryId,
        is_active: true
      })
        .sort({ name: 1 })
        .lean();
    } catch (error) {
      logger.error('Error finding subcategories:', error);
      throw new DatabaseError(
        'Error retrieving subcategories',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Get category tree with product counts
   * @returns {Promise<Array>} Category tree with counts
   */
  async getCategoryTree() {
    try {
      const Product = mongoose.model('Product');

      // Get all categories with product counts
      const categories = await Category.aggregate([
        {
          $match: { is_active: true }
        },
        {
          $lookup: {
            from: 'products',
            let: { categoryId: '$_id' },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ['$category_id', '$$categoryId'] },
                      { $eq: ['$is_active', true] }
                    ]
                  }
                }
              },
              { $count: 'count' }
            ],
            as: 'productCount'
          }
        },
        {
          $addFields: {
            productCount: {
              $ifNull: [{ $arrayElemAt: ['$productCount.count', 0] }, 0]
            }
          }
        },
        {
          $sort: { level: 1, name: 1 }
        }
      ]);

      // Build hierarchical structure
      return this._buildTree(categories);
    } catch (error) {
      logger.error('Error getting category tree:', error);
      throw new DatabaseError(
        'Error retrieving category tree',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Get category statistics
   * @param {string} categoryId - Category ID
   * @returns {Promise<Object>} Category statistics
   */
  async getCategoryStats(categoryId) {
    try {
      const Product = mongoose.model('Product');

      const stats = await Product.aggregate([
        {
          $match: {
            category_id: mongoose.Types.ObjectId(categoryId),
            is_active: true
          }
        },
        {
          $group: {
            _id: null,
            totalProducts: { $sum: 1 },
            avgPrice: { $avg: '$price' },
            minPrice: { $min: '$price' },
            maxPrice: { $max: '$price' },
            avgRating: { $avg: '$average_rating' },
            totalReviews: { $sum: '$review_count' }
          }
        }
      ]);

      return stats[0] || {
        totalProducts: 0,
        avgPrice: 0,
        minPrice: 0,
        maxPrice: 0,
        avgRating: 0,
        totalReviews: 0
      };
    } catch (error) {
      logger.error('Error getting category stats:', error);
      throw new DatabaseError(
        'Error retrieving category statistics',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Helper: Populate children recursively
   * @private
   */
  async _populateChildren(category) {
    const children = await Category.find({
      parent_category_id: category._id,
      is_active: true
    })
      .sort({ name: 1 })
      .lean();

    if (children.length > 0) {
      category.children = await Promise.all(
        children.map(child => this._populateChildren(child))
      );
    } else {
      category.children = [];
    }

    return category;
  }

  /**
   * Helper: Build tree from flat array
   * @private
   */
  _buildTree(categories) {
    const categoryMap = {};
    const rootCategories = [];

    // Create a map of categories
    categories.forEach(category => {
      categoryMap[category._id.toString()] = {
        ...category,
        children: []
      };
    });

    // Build the tree
    categories.forEach(category => {
      const categoryNode = categoryMap[category._id.toString()];
      
      if (category.parent_category_id) {
        const parentId = category.parent_category_id.toString();
        if (categoryMap[parentId]) {
          categoryMap[parentId].children.push(categoryNode);
        }
      } else {
        rootCategories.push(categoryNode);
      }
    });

    return rootCategories;
  }

  /**
   * Create new category
   * @param {Object} categoryData - Category data
   * @returns {Promise<Object>} Created category
   */
  async create(categoryData) {
    try {
      const category = await Category.create(categoryData);
      return category.toObject();
    } catch (error) {
      logger.error('Error creating category:', error);
      throw new DatabaseError(
        'Error creating category',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Update category
   * @param {string} categoryId - Category ID
   * @param {Object} updateData - Update data
   * @returns {Promise<Object>} Updated category
   */
  async update(categoryId, updateData) {
    try {
      const category = await Category.findByIdAndUpdate(
        categoryId,
        updateData,
        { new: true, runValidators: true }
      );
      return category;
    } catch (error) {
      logger.error('Error updating category:', error);
      throw new DatabaseError(
        'Error updating category',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Delete category (soft delete)
   * @param {string} categoryId - Category ID
   * @returns {Promise<Object>} Deleted category
   */
  async delete(categoryId) {
    try {
      return await Category.findByIdAndUpdate(
        categoryId,
        { is_active: false },
        { new: true }
      );
    } catch (error) {
      logger.error('Error deleting category:', error);
      throw new DatabaseError(
        'Error deleting category',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }
}

module.exports = CategoryRepository;
