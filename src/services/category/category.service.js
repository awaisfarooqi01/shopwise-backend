/**
 * Category Service
 * Business logic for category operations
 */

const CategoryRepository = require('../../repositories/category.repository');
const { NotFoundError, ValidationError } = require('../../errors');
const { ERROR_CODES } = require('../../constants/error-codes');
const mongoose = require('mongoose');

class CategoryService {
  constructor() {
    this.categoryRepository = new CategoryRepository();
  }

  /**
   * Get all categories
   * @param {boolean} hierarchical - Return hierarchical structure
   * @param {boolean} includeStats - Include product statistics
   * @returns {Promise<Object>} Categories data
   */
  async getAllCategories(hierarchical = false, includeStats = false) {
    if (includeStats) {
      const categoryTree = await this.categoryRepository.getCategoryTree();
      return {
        categories: categoryTree,
        totalCategories: this._countCategories(categoryTree),
        hierarchical: true,
        includesStats: true
      };
    }

    const categories = await this.categoryRepository.findAll(hierarchical);

    return {
      categories,
      totalCategories: hierarchical 
        ? this._countCategories(categories)
        : categories.length,
      hierarchical
    };
  }

  /**
   * Get category by ID
   * @param {string} categoryId - Category ID
   * @param {boolean} includeStats - Include statistics
   * @returns {Promise<Object>} Category data
   */
  async getCategoryById(categoryId, includeStats = false) {
    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(categoryId)) {
      throw new ValidationError(
        'Invalid category ID format',
        ERROR_CODES.INVALID_OBJECT_ID
      );
    }

    const category = await this.categoryRepository.findById(categoryId);

    if (!category) {
      throw new NotFoundError(
        'Category not found',
        ERROR_CODES.CATEGORY_NOT_FOUND
      );
    }

    // Get subcategories
    const subcategories = await this.categoryRepository.findSubcategories(categoryId);

    const result = {
      category,
      subcategories,
      subcategoriesCount: subcategories.length
    };

    // Include statistics if requested
    if (includeStats) {
      const stats = await this.categoryRepository.getCategoryStats(categoryId);
      result.stats = stats;
    }

    return result;
  }

  /**
   * Get subcategories of a category
   * @param {string} categoryId - Parent category ID
   * @returns {Promise<Object>} Subcategories data
   */
  async getSubcategories(categoryId) {
    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(categoryId)) {
      throw new ValidationError(
        'Invalid category ID format',
        ERROR_CODES.INVALID_OBJECT_ID
      );
    }

    // Verify parent category exists
    const parentCategory = await this.categoryRepository.findById(categoryId);
    if (!parentCategory) {
      throw new NotFoundError(
        'Parent category not found',
        ERROR_CODES.CATEGORY_NOT_FOUND
      );
    }

    const subcategories = await this.categoryRepository.findSubcategories(categoryId);

    return {
      parentCategory: {
        _id: parentCategory._id,
        name: parentCategory.name,
        icon: parentCategory.icon,
        level: parentCategory.level
      },
      subcategories,
      totalSubcategories: subcategories.length
    };
  }

  /**
   * Get category tree with statistics
   * @returns {Promise<Object>} Category tree
   */
  async getCategoryTree() {
    const categoryTree = await this.categoryRepository.getCategoryTree();

    return {
      categories: categoryTree,
      totalCategories: this._countCategories(categoryTree),
      hierarchical: true
    };
  }

  /**
   * Helper: Count total categories in tree
   * @private
   */
  _countCategories(categories) {
    let count = categories.length;
    
    categories.forEach(category => {
      if (category.children && category.children.length > 0) {
        count += this._countCategories(category.children);
      }
    });

    return count;
  }
}

module.exports = CategoryService;
