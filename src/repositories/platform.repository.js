/**
 * Platform Repository
 * Data access layer for e-commerce platforms
 */

const Platform = require('../models/platform.model');
const { NotFoundError } = require('../errors');
const { logger } = require('../utils/logger');

class PlatformRepository {
  /**
   * Find all platforms
   * @param {Object} filters - Query filters
   * @returns {Promise<Array>} Platforms
   */
  async findAll(filters = {}) {
    try {
      const query = {};
      
      if (filters.is_active !== undefined) {
        query.is_active = filters.is_active;
      }

      const platforms = await Platform.find(query).sort({ name: 1 }).lean();
      return platforms;
    } catch (error) {
      logger.error('Error finding all platforms:', error);
      throw error;
    }
  }

  /**
   * Find platform by ID
   * @param {string} platformId - Platform ID
   * @returns {Promise<Object>} Platform
   */
  async findById(platformId) {
    try {
      const platform = await Platform.findById(platformId).lean();
      
      if (!platform) {
        throw new NotFoundError('Platform not found');
      }

      return platform;
    } catch (error) {
      logger.error('Error finding platform by ID:', error);
      throw error;
    }
  }

  /**
   * Find platform by name
   * @param {string} name - Platform name
   * @returns {Promise<Object>} Platform
   */
  async findByName(name) {
    try {
      const platform = await Platform.findOne({ name }).lean();
      return platform;
    } catch (error) {
      logger.error('Error finding platform by name:', error);
      throw error;
    }
  }

  /**
   * Create new platform
   * @param {Object} platformData - Platform data
   * @returns {Promise<Object>} Created platform
   */
  async create(platformData) {
    try {
      const platform = await Platform.create(platformData);
      return platform;
    } catch (error) {
      logger.error('Error creating platform:', error);
      throw error;
    }
  }

  /**
   * Update platform
   * @param {string} platformId - Platform ID
   * @param {Object} updateData - Update data
   * @returns {Promise<Object>} Updated platform
   */
  async update(platformId, updateData) {
    try {
      const platform = await Platform.findByIdAndUpdate(
        platformId,
        updateData,
        { new: true, runValidators: true }
      );

      if (!platform) {
        throw new NotFoundError('Platform not found');
      }

      return platform;
    } catch (error) {
      logger.error('Error updating platform:', error);
      throw error;
    }
  }

  /**
   * Delete platform
   * @param {string} platformId - Platform ID
   * @returns {Promise<Object>} Deleted platform
   */
  async delete(platformId) {
    try {
      const platform = await Platform.findByIdAndDelete(platformId);

      if (!platform) {
        throw new NotFoundError('Platform not found');
      }

      return platform;
    } catch (error) {
      logger.error('Error deleting platform:', error);
      throw error;
    }
  }

  /**
   * Get active platforms
   * @returns {Promise<Array>} Active platforms
   */
  async getActivePlatforms() {
    try {
      const platforms = await Platform.find({ is_active: true })
        .select('name domain logo_url')
        .sort({ name: 1 })
        .lean();
      
      return platforms;
    } catch (error) {
      logger.error('Error getting active platforms:', error);
      throw error;
    }
  }

  /**
   * Update scraping config
   * @param {string} platformId - Platform ID
   * @param {Object} scrapingConfig - Scraping configuration
   * @returns {Promise<Object>} Updated platform
   */
  async updateScrapingConfig(platformId, scrapingConfig) {
    try {
      const platform = await Platform.findByIdAndUpdate(
        platformId,
        { scraping_config: scrapingConfig },
        { new: true, runValidators: true }
      );

      if (!platform) {
        throw new NotFoundError('Platform not found');
      }

      return platform;
    } catch (error) {
      logger.error('Error updating scraping config:', error);
      throw error;
    }
  }

  /**
   * Check if platform name exists
   * @param {string} name - Platform name
   * @param {string} excludeId - Platform ID to exclude from check
   * @returns {Promise<boolean>} Whether name exists
   */
  async nameExists(name, excludeId = null) {
    try {
      const query = { name };
      if (excludeId) {
        query._id = { $ne: excludeId };
      }
      
      const platform = await Platform.findOne(query);
      return !!platform;
    } catch (error) {
      logger.error('Error checking platform name existence:', error);
      throw error;
    }
  }
}

module.exports = new PlatformRepository();
