/**
 * Platform Service
 * Business logic for e-commerce platform management
 */

const platformRepository = require('../../repositories/platform.repository');
const { ValidationError, NotFoundError, ConflictError } = require('../../errors');
const { ERROR_CODES } = require('../../constants/error-codes');
const { logger } = require('../../utils/logger');
const mongoose = require('mongoose');

class PlatformService {
  /**
   * Get all platforms
   * @param {Object} filters - Query filters
   * @returns {Promise<Array>} Platforms
   */
  async getAllPlatforms(filters = {}) {
    try {
      const queryFilters = {};

      if (filters.is_active !== undefined) {
        queryFilters.is_active = filters.is_active === 'true' || filters.is_active === true;
      }

      const platforms = await platformRepository.findAll(queryFilters);

      logger.info(`Retrieved ${platforms.length} platforms`);
      return platforms;
    } catch (error) {
      logger.error('Error getting all platforms:', error);
      throw error;
    }
  }

  /**
   * Get platform by ID
   * @param {string} platformId - Platform ID
   * @returns {Promise<Object>} Platform
   */
  async getPlatformById(platformId) {
    try {
      // Validate ObjectId
      if (!mongoose.Types.ObjectId.isValid(platformId)) {
        throw new ValidationError('Invalid platform ID', ERROR_CODES.INVALID_OBJECT_ID);
      }

      const platform = await platformRepository.findById(platformId);

      if (!platform) {
        throw new NotFoundError('Platform not found', ERROR_CODES.PLATFORM_NOT_FOUND);
      }

      logger.info(`Platform retrieved: ${platformId}`);
      return platform;
    } catch (error) {
      logger.error('Error getting platform by ID:', error);
      throw error;
    }
  }

  /**
   * Get active platforms
   * @returns {Promise<Array>} Active platforms
   */
  async getActivePlatforms() {
    try {
      const platforms = await platformRepository.getActivePlatforms();

      logger.info(`Retrieved ${platforms.length} active platforms`);
      return platforms;
    } catch (error) {
      logger.error('Error getting active platforms:', error);
      throw error;
    }
  }

  /**
   * Create new platform (Admin only)
   * @param {Object} platformData - Platform data
   * @returns {Promise<Object>} Created platform
   */
  async createPlatform(platformData) {
    try {
      const { name, domain, base_url, logo_url, scraping_config } = platformData;

      // Validate required fields
      if (!name || !domain || !base_url) {
        throw new ValidationError(
          'Name, domain, and base_url are required',
          ERROR_CODES.MISSING_REQUIRED_FIELD
        );
      }

      // Check if platform name already exists
      const existingPlatform = await platformRepository.findByName(name);
      if (existingPlatform) {
        throw new ConflictError(
          'Platform with this name already exists',
          ERROR_CODES.RESOURCE_ALREADY_EXISTS
        );
      }

      // Create platform
      const platform = await platformRepository.create({
        name: name.trim(),
        domain: domain.trim(),
        base_url: base_url.trim(),
        logo_url: logo_url?.trim(),
        scraping_config,
        is_active: true,
      });

      logger.info(`Platform created: ${platform.name}`);
      return platform;
    } catch (error) {
      logger.error('Error creating platform:', error);
      throw error;
    }
  }

  /**
   * Update platform (Admin only)
   * @param {string} platformId - Platform ID
   * @param {Object} updateData - Update data
   * @returns {Promise<Object>} Updated platform
   */
  async updatePlatform(platformId, updateData) {
    try {
      // Validate ObjectId
      if (!mongoose.Types.ObjectId.isValid(platformId)) {
        throw new ValidationError('Invalid platform ID', ERROR_CODES.INVALID_OBJECT_ID);
      }

      // Check if platform exists
      const existingPlatform = await platformRepository.findById(platformId);
      if (!existingPlatform) {
        throw new NotFoundError('Platform not found', ERROR_CODES.PLATFORM_NOT_FOUND);
      }

      // Check if name is being updated and already exists
      if (updateData.name && updateData.name !== existingPlatform.name) {
        const nameExists = await platformRepository.nameExists(updateData.name, platformId);
        if (nameExists) {
          throw new ConflictError(
            'Platform with this name already exists',
            ERROR_CODES.RESOURCE_ALREADY_EXISTS
          );
        }
      }

      // Update platform
      const platform = await platformRepository.update(platformId, updateData);

      logger.info(`Platform updated: ${platformId}`);
      return platform;
    } catch (error) {
      logger.error('Error updating platform:', error);
      throw error;
    }
  }

  /**
   * Delete platform (Admin only)
   * @param {string} platformId - Platform ID
   * @returns {Promise<Object>} Result
   */
  async deletePlatform(platformId) {
    try {
      // Validate ObjectId
      if (!mongoose.Types.ObjectId.isValid(platformId)) {
        throw new ValidationError('Invalid platform ID', ERROR_CODES.INVALID_OBJECT_ID);
      }

      // Check if platform exists
      const platform = await platformRepository.findById(platformId);
      if (!platform) {
        throw new NotFoundError('Platform not found', ERROR_CODES.PLATFORM_NOT_FOUND);
      }

      // Delete platform
      await platformRepository.delete(platformId);

      logger.info(`Platform deleted: ${platformId}`);
      return { message: 'Platform deleted successfully' };
    } catch (error) {
      logger.error('Error deleting platform:', error);
      throw error;
    }
  }

  /**
   * Update platform scraping configuration (Admin only)
   * @param {string} platformId - Platform ID
   * @param {Object} scrapingConfig - Scraping configuration
   * @returns {Promise<Object>} Updated platform
   */
  async updateScrapingConfig(platformId, scrapingConfig) {
    try {
      // Validate ObjectId
      if (!mongoose.Types.ObjectId.isValid(platformId)) {
        throw new ValidationError('Invalid platform ID', ERROR_CODES.INVALID_OBJECT_ID);
      }

      // Check if platform exists
      const existingPlatform = await platformRepository.findById(platformId);
      if (!existingPlatform) {
        throw new NotFoundError('Platform not found', ERROR_CODES.PLATFORM_NOT_FOUND);
      }

      // Update scraping config
      const platform = await platformRepository.updateScrapingConfig(
        platformId,
        scrapingConfig
      );

      logger.info(`Scraping config updated for platform: ${platformId}`);
      return platform;
    } catch (error) {
      logger.error('Error updating scraping config:', error);
      throw error;
    }
  }

  /**
   * Get products from a specific platform
   * @param {string} platformId - Platform ID
   * @param {Object} options - Query options
   * @returns {Promise<Object>} Products from platform
   */
  async getPlatformProducts(platformId, options = {}) {
    try {
      // Validate ObjectId
      if (!mongoose.Types.ObjectId.isValid(platformId)) {
        throw new ValidationError('Invalid platform ID', ERROR_CODES.INVALID_OBJECT_ID);
      }

      // Check if platform exists
      const platform = await platformRepository.findById(platformId);
      if (!platform) {
        throw new NotFoundError('Platform not found', ERROR_CODES.PLATFORM_NOT_FOUND);
      }

      // Get products from this platform
      const productRepository = require('../../repositories/product.repository');
      const products = await productRepository.findByPlatform(platformId, options);

      logger.info(`Retrieved ${products.products.length} products from platform: ${platformId}`);
      return products;
    } catch (error) {
      logger.error('Error getting platform products:', error);
      throw error;
    }
  }
}

module.exports = PlatformService;
