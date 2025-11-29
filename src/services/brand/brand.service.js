/**
 * Brand Service
 * Business logic for brand CRUD operations
 */

const BrandRepository = require('../../repositories/brand.repository');
const { NotFoundError, ValidationError } = require('../../errors');
const { ERROR_CODES } = require('../../constants/error-codes');
const mongoose = require('mongoose');

class BrandService {
  constructor() {
    this.brandRepository = BrandRepository;
  }

  /**
   * Get all brands
   * @param {Object} options - Query options
   * @returns {Promise<Object>} Brands data
   */
  async getAllBrands(options = {}) {
    const brands = await this.brandRepository.findAll(options);

    return {
      brands,
      total: brands.length,
      options
    };
  }

  /**
   * Get brand by ID
   * @param {string} brandId - Brand ID
   * @returns {Promise<Object>} Brand data
   */
  async getBrandById(brandId) {
    if (!mongoose.Types.ObjectId.isValid(brandId)) {
      throw new ValidationError(
        'Invalid brand ID format',
        ERROR_CODES.INVALID_OBJECT_ID
      );
    }

    const brand = await this.brandRepository.findById(brandId);

    if (!brand) {
      throw new NotFoundError(
        'Brand not found',
        ERROR_CODES.BRAND_NOT_FOUND
      );
    }

    return { brand };
  }

  /**
   * Search brands
   * @param {string} searchTerm - Search term
   * @param {Object} options - Search options
   * @returns {Promise<Object>} Search results
   */
  async searchBrands(searchTerm, options = {}) {
    if (!searchTerm || searchTerm.trim().length === 0) {
      throw new ValidationError(
        'Search term is required',
        ERROR_CODES.VALIDATION_ERROR
      );
    }

    const brands = await this.brandRepository.search(searchTerm, options);

    return {
      brands,
      total: brands.length,
      searchTerm
    };
  }

  /**
   * Create a new brand
   * @param {Object} brandData - Brand data
   * @returns {Promise<Object>} Created brand
   */
  async createBrand(brandData) {
    // Validate required fields
    if (!brandData.name) {
      throw new ValidationError(
        'Brand name is required',
        ERROR_CODES.VALIDATION_ERROR
      );
    }

    // Check if brand already exists
    const existing = await this.brandRepository.findByNameOrAlias(brandData.name);
    if (existing) {
      throw new ValidationError(
        'Brand with this name already exists',
        ERROR_CODES.DUPLICATE_ENTRY
      );
    }

    const brand = await this.brandRepository.create(brandData);

    return { brand };
  }

  /**
   * Update a brand
   * @param {string} brandId - Brand ID
   * @param {Object} updateData - Update data
   * @returns {Promise<Object>} Updated brand
   */
  async updateBrand(brandId, updateData) {
    if (!mongoose.Types.ObjectId.isValid(brandId)) {
      throw new ValidationError(
        'Invalid brand ID format',
        ERROR_CODES.INVALID_OBJECT_ID
      );
    }

    // Check if brand exists
    const existing = await this.brandRepository.findById(brandId);
    if (!existing) {
      throw new NotFoundError(
        'Brand not found',
        ERROR_CODES.BRAND_NOT_FOUND
      );
    }

    const brand = await this.brandRepository.update(brandId, updateData);

    return { brand };
  }

  /**
   * Delete a brand (soft delete)
   * @param {string} brandId - Brand ID
   * @returns {Promise<Object>} Deletion result
   */
  async deleteBrand(brandId) {
    if (!mongoose.Types.ObjectId.isValid(brandId)) {
      throw new ValidationError(
        'Invalid brand ID format',
        ERROR_CODES.INVALID_OBJECT_ID
      );
    }

    // Check if brand exists
    const existing = await this.brandRepository.findById(brandId);
    if (!existing) {
      throw new NotFoundError(
        'Brand not found',
        ERROR_CODES.BRAND_NOT_FOUND
      );
    }

    const success = await this.brandRepository.delete(brandId);

    return {
      success,
      message: 'Brand deleted successfully'
    };
  }

  /**
   * Add alias to brand
   * @param {string} brandId - Brand ID
   * @param {string} alias - Alias to add
   * @returns {Promise<Object>} Updated brand
   */
  async addAlias(brandId, alias) {
    if (!mongoose.Types.ObjectId.isValid(brandId)) {
      throw new ValidationError(
        'Invalid brand ID format',
        ERROR_CODES.INVALID_OBJECT_ID
      );
    }

    if (!alias || alias.trim().length === 0) {
      throw new ValidationError(
        'Alias is required',
        ERROR_CODES.VALIDATION_ERROR
      );
    }

    const brand = await this.brandRepository.addAlias(brandId, alias);

    if (!brand) {
      throw new NotFoundError(
        'Brand not found',
        ERROR_CODES.BRAND_NOT_FOUND
      );
    }

    return { brand };
  }

  /**
   * Get top brands
   * @param {string} sortBy - Sort criteria (product_count|popularity_score)
   * @param {number} limit - Number of brands
   * @returns {Promise<Object>} Top brands
   */
  async getTopBrands(sortBy = 'product_count', limit = 10) {
    let brands;

    if (sortBy === 'popularity_score') {
      brands = await this.brandRepository.getTopByPopularity(limit);
    } else {
      brands = await this.brandRepository.getTopByProductCount(limit);
    }

    return {
      brands,
      total: brands.length,
      sortBy
    };
  }

  /**
   * Get brands by country
   * @param {string} country - Country code
   * @returns {Promise<Object>} Brands from country
   */
  async getBrandsByCountry(country) {
    if (!country || country.trim().length === 0) {
      throw new ValidationError(
        'Country is required',
        ERROR_CODES.VALIDATION_ERROR
      );
    }

    const brands = await this.brandRepository.getByCountry(country);

    return {
      brands,
      total: brands.length,
      country
    };
  }

  /**
   * Get brand statistics
   * @returns {Promise<Object>} Brand statistics
   */
  async getStatistics() {
    const stats = await this.brandRepository.getStatistics();

    return { stats };
  }

  /**
   * Merge two brands
   * @param {string} sourceBrandId - Source brand ID (will be deleted)
   * @param {string} targetBrandId - Target brand ID (will receive data)
   * @returns {Promise<Object>} Merge result
   */
  async mergeBrands(sourceBrandId, targetBrandId) {
    if (!mongoose.Types.ObjectId.isValid(sourceBrandId) ||
        !mongoose.Types.ObjectId.isValid(targetBrandId)) {
      throw new ValidationError(
        'Invalid brand ID format',
        ERROR_CODES.INVALID_OBJECT_ID
      );
    }

    if (sourceBrandId === targetBrandId) {
      throw new ValidationError(
        'Cannot merge brand with itself',
        ERROR_CODES.VALIDATION_ERROR
      );
    }

    const brand = await this.brandRepository.mergeBrands(sourceBrandId, targetBrandId);

    if (!brand) {
      throw new NotFoundError(
        'One or both brands not found',
        ERROR_CODES.BRAND_NOT_FOUND
      );
    }

    return {
      brand,
      message: 'Brands merged successfully'
    };
  }
}

module.exports = new BrandService();
