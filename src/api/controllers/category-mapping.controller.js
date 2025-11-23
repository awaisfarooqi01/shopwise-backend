/**
 * Category Mapping Controller
 * Handles HTTP requests for category mapping operations
 */

const CategoryMappingService = require('../../services/brand/category-mapping.service');
const { successResponse } = require('../../utils/response');
const { logger } = require('../../utils/logger');

class CategoryMappingController {
  constructor() {
    this.mappingService = CategoryMappingService;
  }

  /**
   * Get all category mappings
   * GET /api/v1/category-mappings
   */
  async getAllMappings(req, res, next) {
    try {
      const {
        platform_id,
        our_category_id,
        is_verified,
        mapping_type,
        limit = 100,
        page = 1
      } = req.query;

      const options = {
        platform_id,
        our_category_id,
        is_verified: is_verified === 'true' ? true : is_verified === 'false' ? false : undefined,
        mapping_type,
        limit: parseInt(limit),
        skip: (parseInt(page) - 1) * parseInt(limit)
      };

      const mappings = await this.mappingService.getAllMappings(options);

      logger.info('Category mappings retrieved', {
        count: mappings.length,
        page,
        limit
      });

      return successResponse(
        res,
        {
          mappings,
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total: mappings.length
          }
        },
        'Category mappings retrieved successfully'
      );
    } catch (error) {
      logger.error('Error in getAllMappings controller:', error);
      next(error);
    }
  }

  /**
   * Get mapping by ID
   * GET /api/v1/category-mappings/:id
   */
  async getMappingById(req, res, next) {
    try {
      const { id } = req.params;

      const mapping = await this.mappingService.getMappingById(id);

      logger.info('Category mapping retrieved', { mappingId: id });

      return successResponse(
        res,
        { mapping },
        'Category mapping retrieved successfully'
      );
    } catch (error) {
      logger.error('Error in getMappingById controller:', error);
      next(error);
    }
  }

  /**
   * Create manual mapping
   * POST /api/v1/category-mappings
   */
  async createMapping(req, res, next) {
    try {
      const mappingData = req.body;

      const mapping = await this.mappingService.createManualMapping(mappingData);

      logger.info('Category mapping created', {
        mappingId: mapping._id,
        platformId: mapping.platform_id,
        platformCategory: mapping.platform_category
      });

      return successResponse(
        res,
        { mapping },
        'Category mapping created successfully',
        201
      );
    } catch (error) {
      logger.error('Error in createMapping controller:', error);
      next(error);
    }
  }

  /**
   * Update mapping
   * PATCH /api/v1/category-mappings/:id
   */
  async updateMapping(req, res, next) {
    try {
      const { id } = req.params;
      const updateData = req.body;

      const mapping = await this.mappingService.updateMapping(id, updateData);

      logger.info('Category mapping updated', { mappingId: id });

      return successResponse(
        res,
        { mapping },
        'Category mapping updated successfully'
      );
    } catch (error) {
      logger.error('Error in updateMapping controller:', error);
      next(error);
    }
  }

  /**
   * Delete mapping
   * DELETE /api/v1/category-mappings/:id
   */
  async deleteMapping(req, res, next) {
    try {
      const { id } = req.params;

      await this.mappingService.deleteMapping(id);

      logger.info('Category mapping deleted', { mappingId: id });

      return successResponse(
        res,
        null,
        'Category mapping deleted successfully'
      );
    } catch (error) {
      logger.error('Error in deleteMapping controller:', error);
      next(error);
    }
  }

  /**
   * Verify mapping
   * POST /api/v1/category-mappings/:id/verify
   */
  async verifyMapping(req, res, next) {
    try {
      const { id } = req.params;

      const mapping = await this.mappingService.verifyMapping(id);

      logger.info('Category mapping verified', { mappingId: id });

      return successResponse(
        res,
        { mapping },
        'Category mapping verified successfully'
      );
    } catch (error) {
      logger.error('Error in verifyMapping controller:', error);
      next(error);
    }
  }

  /**
   * Get platform mappings
   * GET /api/v1/category-mappings/platform/:platformId
   */
  async getPlatformMappings(req, res, next) {
    try {
      const { platformId } = req.params;

      const mappings = await this.mappingService.getPlatformMappings(platformId);

      logger.info('Platform mappings retrieved', {
        platformId,
        count: mappings.length
      });

      return successResponse(
        res,
        { mappings, count: mappings.length },
        'Platform mappings retrieved successfully'
      );
    } catch (error) {
      logger.error('Error in getPlatformMappings controller:', error);
      next(error);
    }
  }

  /**
   * Get unmapped categories
   * GET /api/v1/category-mappings/unmapped/:platformId
   */
  async getUnmappedCategories(req, res, next) {
    try {
      const { platformId } = req.params;
      const { min_usage = 1 } = req.query;

      const unmapped = await this.mappingService.getUnmappedCategories(
        platformId,
        parseInt(min_usage)
      );

      logger.info('Unmapped categories retrieved', {
        platformId,
        count: unmapped.length
      });

      return successResponse(
        res,
        { unmapped, count: unmapped.length },
        'Unmapped categories retrieved successfully'
      );
    } catch (error) {
      logger.error('Error in getUnmappedCategories controller:', error);
      next(error);
    }
  }

  /**
   * Get mappings needing review
   * GET /api/v1/category-mappings/review
   */
  async getMappingsNeedingReview(req, res, next) {
    try {
      const { max_confidence = 0.7 } = req.query;

      const mappings = await this.mappingService.getMappingsNeedingReview(
        parseFloat(max_confidence)
      );

      logger.info('Mappings needing review retrieved', { count: mappings.length });

      return successResponse(
        res,
        { mappings, count: mappings.length },
        'Mappings needing review retrieved successfully'
      );
    } catch (error) {
      logger.error('Error in getMappingsNeedingReview controller:', error);
      next(error);
    }
  }

  /**
   * Map category
   * POST /api/v1/category-mappings/map
   */
  async mapCategory(req, res, next) {
    try {
      const {
        platform_id,
        platform_category,
        platform_category_path,
        auto_create = true,
        min_confidence = 0.7
      } = req.body;

      const result = await this.mappingService.mapCategory(
        platform_id,
        platform_category,
        {
          platformCategoryPath: platform_category_path,
          autoCreate: auto_create,
          minConfidence: parseFloat(min_confidence)
        }
      );

      logger.info('Category mapped', {
        platformId: platform_id,
        platformCategory: platform_category,
        confidence: result.confidence,
        source: result.source
      });

      return successResponse(
        res,
        { result },
        'Category mapped successfully'
      );
    } catch (error) {
      logger.error('Error in mapCategory controller:', error);
      next(error);
    }
  }

  /**
   * Batch map categories
   * POST /api/v1/category-mappings/map/batch
   */
  async batchMapCategories(req, res, next) {
    try {
      const {
        platform_id,
        categories,
        auto_create = true,
        min_confidence = 0.7
      } = req.body;

      const results = await this.mappingService.batchMap(
        platform_id,
        categories,
        {
          autoCreate: auto_create,
          minConfidence: parseFloat(min_confidence)
        }
      );

      logger.info('Batch category mapping completed', {
        platformId: platform_id,
        totalProcessed: results.totalProcessed,
        mapped: results.mapped
      });

      return successResponse(
        res,
        results,
        'Batch mapping completed successfully'
      );
    } catch (error) {
      logger.error('Error in batchMapCategories controller:', error);
      next(error);
    }
  }

  /**
   * Learn from correction
   * POST /api/v1/category-mappings/learn
   */
  async learnFromCorrection(req, res, next) {
    try {
      const {
        platform_id,
        platform_category,
        correct_category_id,
        correct_subcategory_id
      } = req.body;

      const mapping = await this.mappingService.learnFromCorrection(
        platform_id,
        platform_category,
        correct_category_id,
        correct_subcategory_id
      );

      logger.info('Learning from correction', {
        platformId: platform_id,
        platformCategory: platform_category,
        correctCategoryId: correct_category_id
      });

      return successResponse(
        res,
        { mapping },
        'Learning completed successfully'
      );
    } catch (error) {
      logger.error('Error in learnFromCorrection controller:', error);
      next(error);
    }
  }

  /**
   * Get mapping statistics
   * GET /api/v1/category-mappings/statistics
   */
  async getStatistics(req, res, next) {
    try {
      const statistics = await this.mappingService.getStatistics();

      logger.info('Mapping statistics retrieved');

      return successResponse(
        res,
        { statistics },
        'Mapping statistics retrieved successfully'
      );
    } catch (error) {
      logger.error('Error in getStatistics controller:', error);
      next(error);
    }
  }
}

module.exports = new CategoryMappingController();
