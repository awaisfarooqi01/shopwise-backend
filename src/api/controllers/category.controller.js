/**
 * Category Controller
 * Handles HTTP requests for category operations
 */

const CategoryService = require('../../services/category/category.service');
const { successResponse } = require('../../utils/response');
const { logger } = require('../../utils/logger');

class CategoryController {
  constructor() {
    this.categoryService = new CategoryService();
  }

  /**
   * Get all categories
   * GET /api/v1/categories
   */
  async getAllCategories(req, res, next) {
    try {
      const hierarchical = req.query.hierarchical === 'true';
      const includeStats = req.query.include_stats === 'true';

      const result = await this.categoryService.getAllCategories(
        hierarchical,
        includeStats
      );

      logger.info('Categories retrieved', {
        count: result.totalCategories,
        hierarchical,
        includeStats
      });

      return successResponse(
        res,
        result,
        'Categories retrieved successfully'
      );
    } catch (error) {
      logger.error('Error in getAllCategories controller:', error);
      next(error);
    }
  }

  /**
   * Get category by ID
   * GET /api/v1/categories/:id
   */
  async getCategoryById(req, res, next) {
    try {
      const { id } = req.params;
      const includeStats = req.query.include_stats === 'true';

      const result = await this.categoryService.getCategoryById(id, includeStats);

      logger.info(`Category retrieved: ${id}`);

      return successResponse(
        res,
        result,
        'Category retrieved successfully'
      );
    } catch (error) {
      logger.error('Error in getCategoryById controller:', error);
      next(error);
    }
  }

  /**
   * Get subcategories of a category
   * GET /api/v1/categories/:categoryId/subcategories
   */
  async getSubcategories(req, res, next) {
    try {
      const { categoryId } = req.params;

      const result = await this.categoryService.getSubcategories(categoryId);

      logger.info(`Subcategories retrieved for category: ${categoryId}`, {
        count: result.totalSubcategories
      });

      return successResponse(
        res,
        result,
        'Subcategories retrieved successfully'
      );
    } catch (error) {
      logger.error('Error in getSubcategories controller:', error);
      next(error);
    }
  }

  /**
   * Get category tree with statistics
   * GET /api/v1/categories/tree
   */
  async getCategoryTree(req, res, next) {
    try {
      const result = await this.categoryService.getCategoryTree();

      logger.info('Category tree retrieved', {
        totalCategories: result.totalCategories
      });

      return successResponse(
        res,
        result,
        'Category tree retrieved successfully'
      );
    } catch (error) {
      logger.error('Error in getCategoryTree controller:', error);
      next(error);
    }
  }
}

module.exports = new CategoryController();
