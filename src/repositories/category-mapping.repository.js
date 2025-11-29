/**
 * Category Mapping Repository
 * Handles database operations for category mappings
 */

const mongoose = require('mongoose');
const CategoryMapping = require('../models/category-mapping.model');
const { DatabaseError } = require('../errors');
const { ERROR_CODES } = require('../constants/error-codes');
const { logger } = require('../utils/logger');

class CategoryMappingRepository {
  /**
   * Find all category mappings
   * @param {Object} options - Query options
   * @returns {Promise<Array>} Category mappings array
   */
  async findAll(options = {}) {
    try {
      const {
        platform_id,
        our_category_id,
        is_verified,
        mapping_type,
        limit = 100,
        skip = 0
      } = options;

      const query = {};
      if (platform_id) query.platform_id = platform_id;
      if (our_category_id) query.our_category_id = our_category_id;
      if (typeof is_verified === 'boolean') query.is_verified = is_verified;
      if (mapping_type) query.mapping_type = mapping_type;

      return await CategoryMapping.find(query)
        .populate('platform_id', 'name code')
        .populate('our_category_id', 'name icon level')
        .populate('our_subcategory_id', 'name icon level')
        .sort({ usage_count: -1, confidence: -1 })
        .limit(limit)
        .skip(skip)
        .lean();
    } catch (error) {
      logger.error('Error finding all category mappings:', error);
      throw new DatabaseError(
        'Error retrieving category mappings',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Find category mapping by ID
   * @param {string} mappingId - Mapping ID
   * @returns {Promise<Object>} Category mapping object
   */
  async findById(mappingId) {
    try {
      if (!mongoose.Types.ObjectId.isValid(mappingId)) {
        return null;
      }

      return await CategoryMapping.findById(mappingId)
        .populate('platform_id', 'name code')
        .populate('our_category_id', 'name icon level')
        .populate('our_subcategory_id', 'name icon level')
        .lean();
    } catch (error) {
      logger.error('Error finding category mapping by ID:', error);
      throw new DatabaseError(
        'Error retrieving category mapping',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Find mapping for platform category
   * @param {string} platformId - Platform ID
   * @param {string} platformCategory - Platform category name
   * @returns {Promise<Object>} Category mapping object
   */
  async findMapping(platformId, platformCategory) {
    try {
      return await CategoryMapping.findMapping(platformId, platformCategory);
    } catch (error) {
      logger.error('Error finding category mapping:', error);
      throw new DatabaseError(
        'Error retrieving category mapping',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Get all mappings for a platform
   * @param {string} platformId - Platform ID
   * @returns {Promise<Array>} Category mappings
   */
  async getByPlatform(platformId) {
    try {
      if (!mongoose.Types.ObjectId.isValid(platformId)) {
        return [];
      }

      return await CategoryMapping.find({ platform_id: platformId })
        .populate('our_category_id', 'name icon level')
        .populate('our_subcategory_id', 'name icon level')
        .sort({ usage_count: -1 })
        .lean();
    } catch (error) {
      logger.error('Error getting mappings by platform:', error);
      throw new DatabaseError(
        'Error retrieving category mappings',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Get unmapped categories for a platform
   * @param {string} platformId - Platform ID
   * @param {number} minUsageCount - Minimum usage count
   * @returns {Promise<Array>} Unmapped platform categories
   */
  async getUnmappedForPlatform(platformId, minUsageCount = 1) {
    try {
      return await CategoryMapping.getUnmappedForPlatform(platformId, minUsageCount);
    } catch (error) {
      logger.error('Error getting unmapped categories:', error);
      throw new DatabaseError(
        'Error retrieving unmapped categories',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Create a new category mapping
   * @param {Object} mappingData - Mapping data
   * @returns {Promise<Object>} Created mapping
   */
  async create(mappingData) {
    try {
      const mapping = new CategoryMapping(mappingData);
      return await mapping.save();
    } catch (error) {
      logger.error('Error creating category mapping:', error);
      if (error.code === 11000) {
        throw new DatabaseError(
          'Mapping for this platform category already exists',
          ERROR_CODES.DUPLICATE_ENTRY
        );
      }
      throw new DatabaseError(
        'Error creating category mapping',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Update a category mapping
   * @param {string} mappingId - Mapping ID
   * @param {Object} updateData - Update data
   * @returns {Promise<Object>} Updated mapping
   */
  async update(mappingId, updateData) {
    try {
      if (!mongoose.Types.ObjectId.isValid(mappingId)) {
        return null;
      }

      // Don't allow direct modification of usage_count
      delete updateData.usage_count;

      return await CategoryMapping.findByIdAndUpdate(
        mappingId,
        { $set: updateData },
        { new: true, runValidators: true }
      )
        .populate('platform_id', 'name code')
        .populate('our_category_id', 'name icon level')
        .populate('our_subcategory_id', 'name icon level')
        .lean();
    } catch (error) {
      logger.error('Error updating category mapping:', error);
      if (error.code === 11000) {
        throw new DatabaseError(
          'Mapping for this platform category already exists',
          ERROR_CODES.DUPLICATE_ENTRY
        );
      }
      throw new DatabaseError(
        'Error updating category mapping',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Delete a category mapping
   * @param {string} mappingId - Mapping ID
   * @returns {Promise<boolean>} Success status
   */
  async delete(mappingId) {
    try {
      if (!mongoose.Types.ObjectId.isValid(mappingId)) {
        return false;
      }

      const result = await CategoryMapping.findByIdAndDelete(mappingId);
      return !!result;
    } catch (error) {
      logger.error('Error deleting category mapping:', error);
      throw new DatabaseError(
        'Error deleting category mapping',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Increment usage count
   * @param {string} mappingId - Mapping ID
   * @returns {Promise<Object>} Updated mapping
   */
  async incrementUsage(mappingId) {
    try {
      if (!mongoose.Types.ObjectId.isValid(mappingId)) {
        return null;
      }

      const mapping = await CategoryMapping.findById(mappingId);
      if (!mapping) {
        return null;
      }

      await mapping.incrementUsage();
      return mapping.toObject();
    } catch (error) {
      logger.error('Error incrementing usage count:', error);
      throw new DatabaseError(
        'Error updating category mapping',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Increment usage by platform category (convenience method)
   * @param {string} platformId - Platform ID
   * @param {string} platformCategory - Platform category name
   * @returns {Promise<Object>} Updated mapping
   */
  async incrementUsageByPlatformCategory(platformId, platformCategory) {
    try {
      const mapping = await this.findMapping(platformId, platformCategory);
      if (!mapping) {
        return null;
      }

      return await this.incrementUsage(mapping._id.toString());
    } catch (error) {
      logger.error('Error incrementing usage by platform category:', error);
      throw new DatabaseError(
        'Error updating category mapping',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Verify a mapping
   * @param {string} mappingId - Mapping ID
   * @returns {Promise<Object>} Updated mapping
   */
  async verify(mappingId) {
    try {
      if (!mongoose.Types.ObjectId.isValid(mappingId)) {
        return null;
      }

      const mapping = await CategoryMapping.findById(mappingId);
      if (!mapping) {
        return null;
      }

      await mapping.verify();
      return mapping.toObject();
    } catch (error) {
      logger.error('Error verifying mapping:', error);
      throw new DatabaseError(
        'Error updating category mapping',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Bulk create category mappings
   * @param {Array} mappingsData - Array of mapping data
   * @returns {Promise<Array>} Created mappings
   */
  async bulkCreate(mappingsData) {
    try {
      return await CategoryMapping.insertMany(mappingsData, { ordered: false });
    } catch (error) {
      logger.error('Error bulk creating category mappings:', error);
      if (error.code === 11000) {
        // Some duplicates, return successfully inserted ones
        return error.insertedDocs || [];
      }
      throw new DatabaseError(
        'Error creating category mappings',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Get mapping statistics
   * @returns {Promise<Object>} Mapping statistics
   */
  async getStatistics() {
    try {
      const [stats] = await CategoryMapping.aggregate([
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            verified: { $sum: { $cond: ['$is_verified', 1, 0] } },
            manual: { $sum: { $cond: [{ $eq: ['$mapping_type', 'manual'] }, 1, 0] } },
            automatic: { $sum: { $cond: [{ $eq: ['$mapping_type', 'automatic'] }, 1, 0] } },
            ml: { $sum: { $cond: [{ $eq: ['$mapping_type', 'ml'] }, 1, 0] } },
            avgConfidence: { $avg: '$confidence' },
            totalUsage: { $sum: '$usage_count' }
          }
        }
      ]);

      return stats || {
        total: 0,
        verified: 0,
        manual: 0,
        automatic: 0,
        ml: 0,
        avgConfidence: 0,
        totalUsage: 0
      };
    } catch (error) {
      logger.error('Error getting mapping statistics:', error);
      throw new DatabaseError(
        'Error retrieving statistics',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Get mappings by confidence threshold
   * @param {number} minConfidence - Minimum confidence (0-1)
   * @returns {Promise<Array>} Mappings above threshold
   */
  async getByConfidence(minConfidence = 0.5) {
    try {
      return await CategoryMapping.find({ 
        confidence: { $gte: minConfidence } 
      })
        .populate('platform_id', 'name code')
        .populate('our_category_id', 'name icon level')
        .populate('our_subcategory_id', 'name icon level')
        .sort({ confidence: -1 })
        .lean();
    } catch (error) {
      logger.error('Error getting mappings by confidence:', error);
      throw new DatabaseError(
        'Error retrieving category mappings',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Get low confidence mappings that need review
   * @param {number} maxConfidence - Maximum confidence (0-1)
   * @returns {Promise<Array>} Mappings needing review
   */
  async getNeedingReview(maxConfidence = 0.7) {
    try {
      return await CategoryMapping.find({ 
        confidence: { $lt: maxConfidence },
        is_verified: false
      })
        .populate('platform_id', 'name code')
        .populate('our_category_id', 'name icon level')
        .populate('our_subcategory_id', 'name icon level')
        .sort({ usage_count: -1, confidence: 1 })
        .lean();
    } catch (error) {
      logger.error('Error getting mappings needing review:', error);
      throw new DatabaseError(
        'Error retrieving category mappings',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Get mappings by type
   * @param {string} mappingType - Mapping type (manual|automatic|ml)
   * @returns {Promise<Array>} Mappings of type
   */
  async getByType(mappingType) {
    try {
      return await CategoryMapping.find({ mapping_type: mappingType })
        .populate('platform_id', 'name code')
        .populate('our_category_id', 'name icon level')
        .populate('our_subcategory_id', 'name icon level')
        .sort({ usage_count: -1 })
        .lean();
    } catch (error) {
      logger.error('Error getting mappings by type:', error);
      throw new DatabaseError(
        'Error retrieving category mappings',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Find or create mapping
   * @param {Object} mappingData - Mapping data
   * @returns {Promise<Object>} Found or created mapping
   */
  async findOrCreate(mappingData) {
    try {
      const existing = await this.findMapping(
        mappingData.platform_id,
        mappingData.platform_category
      );

      if (existing) {
        // Increment usage
        await this.incrementUsage(existing._id.toString());
        return existing;
      }

      return await this.create(mappingData);
    } catch (error) {
      logger.error('Error finding or creating mapping:', error);
      throw new DatabaseError(
        'Error processing category mapping',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Update mapping confidence based on usage
   * @param {string} mappingId - Mapping ID
   * @param {number} newConfidence - New confidence value (0-1)
   * @returns {Promise<Object>} Updated mapping
   */
  async updateConfidence(mappingId, newConfidence) {
    try {
      if (!mongoose.Types.ObjectId.isValid(mappingId)) {
        return null;
      }

      return await CategoryMapping.findByIdAndUpdate(
        mappingId,
        { 
          $set: { 
            confidence: newConfidence,
            mapping_type: newConfidence >= 0.9 ? 'automatic' : 'ml'
          } 
        },
        { new: true }
      )
        .populate('platform_id', 'name code')
        .populate('our_category_id', 'name icon level')
        .populate('our_subcategory_id', 'name icon level')
        .lean();
    } catch (error) {
      logger.error('Error updating mapping confidence:', error);
      throw new DatabaseError(
        'Error updating category mapping',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }
}

module.exports = new CategoryMappingRepository();
