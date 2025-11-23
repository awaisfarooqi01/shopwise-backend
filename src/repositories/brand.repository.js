/**
 * Brand Repository
 * Handles database operations for brands
 */

const mongoose = require('mongoose');
const Brand = require('../models/brand.model');
const { DatabaseError } = require('../errors');
const { ERROR_CODES } = require('../constants/error-codes');
const { logger } = require('../utils/logger');

class BrandRepository {
  /**
   * Find all brands
   * @param {Object} options - Query options
   * @param {boolean} options.includeUnverified - Include unverified brands
   * @param {string} options.sortBy - Sort field (name|product_count|popularity_score)
   * @param {number} options.limit - Limit results
   * @param {number} options.skip - Skip results
   * @returns {Promise<Array>} Brands array
   */
  async findAll(options = {}) {
    try {
      const {
        includeUnverified = false,
        sortBy = 'name',
        limit = 100,
        skip = 0
      } = options;

      const query = {};
      if (!includeUnverified) {
        query.is_verified = true;
      }

      const sortOptions = {};
      switch (sortBy) {
        case 'product_count':
          sortOptions.product_count = -1;
          break;
        case 'popularity_score':
          sortOptions.popularity_score = -1;
          break;
        case 'name':
        default:
          sortOptions.name = 1;
          break;
      }

      return await Brand.find(query)
        .sort(sortOptions)
        .limit(limit)
        .skip(skip)
        .lean();
    } catch (error) {
      logger.error('Error finding all brands:', error);
      throw new DatabaseError(
        'Error retrieving brands',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Find brand by ID
   * @param {string} brandId - Brand ID
   * @returns {Promise<Object>} Brand object
   */
  async findById(brandId) {
    try {
      if (!mongoose.Types.ObjectId.isValid(brandId)) {
        return null;
      }

      return await Brand.findById(brandId).lean();
    } catch (error) {
      logger.error('Error finding brand by ID:', error);
      throw new DatabaseError(
        'Error retrieving brand',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Find brand by name or alias
   * @param {string} name - Brand name or alias
   * @returns {Promise<Object>} Brand object
   */
  async findByNameOrAlias(name) {
    try {
      return await Brand.findByNameOrAlias(name);
    } catch (error) {
      logger.error('Error finding brand by name or alias:', error);
      throw new DatabaseError(
        'Error retrieving brand',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Search brands by text
   * @param {string} searchTerm - Search term
   * @param {Object} options - Search options
   * @returns {Promise<Array>} Matching brands
   */
  async search(searchTerm, options = {}) {
    try {
      const { limit = 20 } = options;
      return await Brand.searchBrands(searchTerm, limit);
    } catch (error) {
      logger.error('Error searching brands:', error);
      throw new DatabaseError(
        'Error searching brands',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Create a new brand
   * @param {Object} brandData - Brand data
   * @returns {Promise<Object>} Created brand
   */
  async create(brandData) {
    try {
      const brand = new Brand(brandData);
      return await brand.save();
    } catch (error) {
      logger.error('Error creating brand:', error);
      if (error.code === 11000) {
        throw new DatabaseError(
          'Brand with this name already exists',
          ERROR_CODES.DUPLICATE_ENTRY
        );
      }
      throw new DatabaseError(
        'Error creating brand',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Update a brand
   * @param {string} brandId - Brand ID
   * @param {Object} updateData - Update data
   * @returns {Promise<Object>} Updated brand
   */
  async update(brandId, updateData) {
    try {
      if (!mongoose.Types.ObjectId.isValid(brandId)) {
        return null;
      }

      // Don't allow direct modification of product_count
      delete updateData.product_count;

      return await Brand.findByIdAndUpdate(
        brandId,
        { $set: updateData },
        { new: true, runValidators: true }
      ).lean();
    } catch (error) {
      logger.error('Error updating brand:', error);
      if (error.code === 11000) {
        throw new DatabaseError(
          'Brand with this name already exists',
          ERROR_CODES.DUPLICATE_ENTRY
        );
      }
      throw new DatabaseError(
        'Error updating brand',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Delete a brand (soft delete by setting is_verified to false)
   * @param {string} brandId - Brand ID
   * @returns {Promise<boolean>} Success status
   */
  async delete(brandId) {
    try {
      if (!mongoose.Types.ObjectId.isValid(brandId)) {
        return false;
      }

      const result = await Brand.findByIdAndUpdate(
        brandId,
        { $set: { is_verified: false } },
        { new: true }
      );

      return !!result;
    } catch (error) {
      logger.error('Error deleting brand:', error);
      throw new DatabaseError(
        'Error deleting brand',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Add alias to brand
   * @param {string} brandId - Brand ID
   * @param {string} alias - Alias to add
   * @returns {Promise<Object>} Updated brand
   */
  async addAlias(brandId, alias) {
    try {
      if (!mongoose.Types.ObjectId.isValid(brandId)) {
        return null;
      }

      const brand = await Brand.findById(brandId);
      if (!brand) {
        return null;
      }

      await brand.addAlias(alias);
      return brand.toObject();
    } catch (error) {
      logger.error('Error adding alias to brand:', error);
      throw new DatabaseError(
        'Error adding alias',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Increment product count
   * @param {string} brandId - Brand ID
   * @returns {Promise<Object>} Updated brand
   */
  async incrementProductCount(brandId) {
    try {
      if (!mongoose.Types.ObjectId.isValid(brandId)) {
        return null;
      }

      const brand = await Brand.findById(brandId);
      if (!brand) {
        return null;
      }

      await brand.incrementProductCount();
      return brand.toObject();
    } catch (error) {
      logger.error('Error incrementing product count:', error);
      throw new DatabaseError(
        'Error updating brand',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Decrement product count
   * @param {string} brandId - Brand ID
   * @returns {Promise<Object>} Updated brand
   */
  async decrementProductCount(brandId) {
    try {
      if (!mongoose.Types.ObjectId.isValid(brandId)) {
        return null;
      }

      const brand = await Brand.findById(brandId);
      if (!brand) {
        return null;
      }

      await brand.decrementProductCount();
      return brand.toObject();
    } catch (error) {
      logger.error('Error decrementing product count:', error);
      throw new DatabaseError(
        'Error updating brand',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Get top brands by product count
   * @param {number} limit - Number of brands to return
   * @returns {Promise<Array>} Top brands
   */
  async getTopByProductCount(limit = 10) {
    try {
      return await Brand.find({ is_verified: true })
        .sort({ product_count: -1 })
        .limit(limit)
        .lean();
    } catch (error) {
      logger.error('Error getting top brands:', error);
      throw new DatabaseError(
        'Error retrieving brands',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Get top brands by popularity score
   * @param {number} limit - Number of brands to return
   * @returns {Promise<Array>} Top brands
   */
  async getTopByPopularity(limit = 10) {
    try {
      return await Brand.find({ is_verified: true })
        .sort({ popularity_score: -1 })
        .limit(limit)
        .lean();
    } catch (error) {
      logger.error('Error getting popular brands:', error);
      throw new DatabaseError(
        'Error retrieving brands',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Get brands by country
   * @param {string} country - Country code
   * @returns {Promise<Array>} Brands from country
   */
  async getByCountry(country) {
    try {
      return await Brand.find({ 
        country: country,
        is_verified: true 
      })
        .sort({ name: 1 })
        .lean();
    } catch (error) {
      logger.error('Error getting brands by country:', error);
      throw new DatabaseError(
        'Error retrieving brands',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Get brand statistics
   * @returns {Promise<Object>} Brand statistics
   */
  async getStatistics() {
    try {
      const [stats] = await Brand.aggregate([
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            verified: { $sum: { $cond: ['$is_verified', 1, 0] } },
            totalProducts: { $sum: '$product_count' },
            avgProductsPerBrand: { $avg: '$product_count' },
            avgPopularity: { $avg: '$popularity_score' }
          }
        }
      ]);

      return stats || {
        total: 0,
        verified: 0,
        totalProducts: 0,
        avgProductsPerBrand: 0,
        avgPopularity: 0
      };
    } catch (error) {
      logger.error('Error getting brand statistics:', error);
      throw new DatabaseError(
        'Error retrieving statistics',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Bulk create brands
   * @param {Array} brandsData - Array of brand data
   * @returns {Promise<Array>} Created brands
   */
  async bulkCreate(brandsData) {
    try {
      return await Brand.insertMany(brandsData, { ordered: false });
    } catch (error) {
      logger.error('Error bulk creating brands:', error);
      if (error.code === 11000) {
        // Some duplicates, return successfully inserted ones
        return error.insertedDocs || [];
      }
      throw new DatabaseError(
        'Error creating brands',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Merge brands (combine aliases and transfer products)
   * @param {string} sourceBrandId - Source brand ID (will be deleted)
   * @param {string} targetBrandId - Target brand ID (will receive data)
   * @returns {Promise<Object>} Updated target brand
   */
  async mergeBrands(sourceBrandId, targetBrandId) {
    try {
      if (!mongoose.Types.ObjectId.isValid(sourceBrandId) || 
          !mongoose.Types.ObjectId.isValid(targetBrandId)) {
        return null;
      }

      const sourceBrand = await Brand.findById(sourceBrandId);
      const targetBrand = await Brand.findById(targetBrandId);

      if (!sourceBrand || !targetBrand) {
        return null;
      }

      // Add source brand name and aliases to target brand
      await targetBrand.addAlias(sourceBrand.name);
      for (const alias of sourceBrand.aliases) {
        await targetBrand.addAlias(alias);
      }

      // Transfer product count
      targetBrand.product_count += sourceBrand.product_count;
      await targetBrand.save();

      // Delete source brand
      await this.delete(sourceBrandId);

      return targetBrand.toObject();
    } catch (error) {
      logger.error('Error merging brands:', error);
      throw new DatabaseError(
        'Error merging brands',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }
}

module.exports = new BrandRepository();
