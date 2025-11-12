/**
 * Platform Controller
 * Handles HTTP requests for platform operations
 */

const PlatformService = require('../../services/platform/platform.service');
const { successResponse } = require('../../utils/response');
const { logger } = require('../../utils/logger');

class PlatformController {
  constructor() {
    this.platformService = new PlatformService();
  }

  /**
   * Get all platforms
   * GET /api/v1/platforms
   */
  async getAllPlatforms(req, res, next) {
    try {
      const filters = {
        is_active: req.query.is_active,
      };

      const platforms = await this.platformService.getAllPlatforms(filters);

      logger.info(`Retrieved ${platforms.length} platforms`);

      return successResponse(
        res,
        { platforms, count: platforms.length },
        'Platforms retrieved successfully',
        200
      );
    } catch (error) {
      logger.error('Error in getAllPlatforms controller:', error);
      next(error);
    }
  }

  /**
   * Get platform by ID
   * GET /api/v1/platforms/:id
   */
  async getPlatformById(req, res, next) {
    try {
      const { id } = req.params;

      const platform = await this.platformService.getPlatformById(id);

      logger.info(`Platform retrieved: ${id}`);

      return successResponse(
        res,
        { platform },
        'Platform retrieved successfully',
        200
      );
    } catch (error) {
      logger.error('Error in getPlatformById controller:', error);
      next(error);
    }
  }

  /**
   * Get active platforms
   * GET /api/v1/platforms/active
   */
  async getActivePlatforms(req, res, next) {
    try {
      const platforms = await this.platformService.getActivePlatforms();

      logger.info(`Retrieved ${platforms.length} active platforms`);

      return successResponse(
        res,
        { platforms, count: platforms.length },
        'Active platforms retrieved successfully',
        200
      );
    } catch (error) {
      logger.error('Error in getActivePlatforms controller:', error);
      next(error);
    }
  }

  /**
   * Create new platform (Admin only)
   * POST /api/v1/platforms
   */
  async createPlatform(req, res, next) {
    try {
      const platformData = req.body;

      const platform = await this.platformService.createPlatform(platformData);

      logger.info(`Platform created: ${platform.name}`);

      return successResponse(
        res,
        { platform },
        'Platform created successfully',
        201
      );
    } catch (error) {
      logger.error('Error in createPlatform controller:', error);
      next(error);
    }
  }

  /**
   * Update platform (Admin only)
   * PUT /api/v1/platforms/:id
   */
  async updatePlatform(req, res, next) {
    try {
      const { id } = req.params;
      const updateData = req.body;

      const platform = await this.platformService.updatePlatform(id, updateData);

      logger.info(`Platform updated: ${id}`);

      return successResponse(
        res,
        { platform },
        'Platform updated successfully',
        200
      );
    } catch (error) {
      logger.error('Error in updatePlatform controller:', error);
      next(error);
    }
  }

  /**
   * Delete platform (Admin only)
   * DELETE /api/v1/platforms/:id
   */
  async deletePlatform(req, res, next) {
    try {
      const { id } = req.params;

      const result = await this.platformService.deletePlatform(id);

      logger.info(`Platform deleted: ${id}`);

      return successResponse(
        res,
        result,
        'Platform deleted successfully',
        200
      );
    } catch (error) {
      logger.error('Error in deletePlatform controller:', error);
      next(error);
    }
  }
}

module.exports = new PlatformController();
