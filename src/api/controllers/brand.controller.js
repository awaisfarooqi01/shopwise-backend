/**
 * Brand Controller
 * Handles HTTP requests for brand operations
 */

const BrandService = require('../../services/brand/brand.service');
const BrandNormalizationService = require('../../services/brand/brand-normalization.service');
const { successResponse } = require('../../utils/response');
const { logger } = require('../../utils/logger');

class BrandController {
  constructor() {
    this.brandService = BrandService;
    this.normalizationService = BrandNormalizationService;
  }

  /**
   * Get all brands
   * GET /api/v1/brands
   */
  async getAllBrands(req, res, next) {
    try {
      const {
        include_unverified = 'false',
        sort_by = 'name',
        limit = 100,
        page = 1
      } = req.query;

      const options = {
        includeUnverified: include_unverified === 'true',
        sortBy: sort_by,
        limit: parseInt(limit),
        skip: (parseInt(page) - 1) * parseInt(limit)
      };

      const { brands, total } = await this.brandService.getAllBrands(options);

      logger.info('Brands retrieved', {
        count: brands.length,
        page,
        limit
      });

      return successResponse(
        res,
        {
          brands,
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total
          }
        },
        'Brands retrieved successfully'
      );
    } catch (error) {
      logger.error('Error in getAllBrands controller:', error);
      next(error);
    }
  }

  /**
   * Get brand by ID
   * GET /api/v1/brands/:id
   */
  async getBrandById(req, res, next) {
    try {
      const { id } = req.params;

      const { brand } = await this.brandService.getBrandById(id);

      logger.info('Brand retrieved', { brandId: id });

      return successResponse(
        res,
        { brand },
        'Brand retrieved successfully'
      );
    } catch (error) {
      logger.error('Error in getBrandById controller:', error);
      next(error);
    }
  }

  /**
   * Search brands
   * GET /api/v1/brands/search
   */
  async searchBrands(req, res, next) {
    try {
      const { q: searchTerm, limit = 20 } = req.query;

      if (!searchTerm) {
        return successResponse(
          res,
          { brands: [] },
          'Search term is required'
        );
      }

      const { brands, total } = await this.brandService.searchBrands(searchTerm, {
        limit: parseInt(limit)
      });

      logger.info('Brand search performed', {
        searchTerm,
        resultsCount: brands.length
      });

      return successResponse(
        res,
        { brands, count: total },
        'Brands search completed'
      );
    } catch (error) {
      logger.error('Error in searchBrands controller:', error);
      next(error);
    }
  }

  /**
   * Create a new brand
   * POST /api/v1/brands
   */
  async createBrand(req, res, next) {
    try {
      const brandData = req.body;

      const { brand } = await this.brandService.createBrand(brandData);

      logger.info('Brand created', { brandId: brand._id, name: brand.name });

      return successResponse(
        res,
        { brand },
        'Brand created successfully',
        201
      );
    } catch (error) {
      logger.error('Error in createBrand controller:', error);
      next(error);
    }
  }

  /**
   * Auto-create brand (for scrapers)
   * POST /api/v1/brands/auto-create
   * @access Public
   */
  async autoCreateBrand(req, res, next) {
    try {
      const { name, normalized_name, country, description, metadata } = req.body;

      // Auto-create with scraper defaults
      const brandData = {
        name: name || 'Unknown',
        normalized_name: normalized_name || (name ? name.toLowerCase().trim() : 'unknown'),
        country: country || 'Unknown',
        description: description || `Auto-created brand: ${name}`,
        is_verified: false, // Always unverified for auto-created brands
        metadata: {
          auto_created: true,
          created_by: 'scraper',
          created_at: new Date(),
          ...metadata
        }
      };      const { brand } = await this.brandService.createBrand(brandData);

      logger.info('Brand auto-created by scraper', { 
        brandId: brand._id, 
        name: brand.name,
        source: metadata?.source_platform || 'unknown'
      });

      return successResponse(
        res,
        { brand },
        'Brand auto-created successfully',
        201
      );
    } catch (error) {
      logger.error('Error in autoCreateBrand controller:', error);
      next(error);
    }
  }

  /**
   * Update a brand
   * PATCH /api/v1/brands/:id
   */
  async updateBrand(req, res, next) {
    try {
      const { id } = req.params;
      const updateData = req.body;

      const { brand } = await this.brandService.updateBrand(id, updateData);

      logger.info('Brand updated', { brandId: id });

      return successResponse(
        res,
        { brand },
        'Brand updated successfully'
      );
    } catch (error) {
      logger.error('Error in updateBrand controller:', error);
      next(error);
    }
  }

  /**
   * Delete a brand
   * DELETE /api/v1/brands/:id
   */
  async deleteBrand(req, res, next) {
    try {
      const { id } = req.params;

      await this.brandService.deleteBrand(id);

      logger.info('Brand deleted', { brandId: id });

      return successResponse(
        res,
        null,
        'Brand deleted successfully'
      );
    } catch (error) {
      logger.error('Error in deleteBrand controller:', error);
      next(error);
    }
  }

  /**
   * Add alias to brand
   * POST /api/v1/brands/:id/aliases
   */
  async addAlias(req, res, next) {
    try {
      const { id } = req.params;
      const { alias } = req.body;

      const { brand } = await this.brandService.addAlias(id, alias);

      logger.info('Alias added to brand', { brandId: id, alias });

      return successResponse(
        res,
        { brand },
        'Alias added successfully'
      );
    } catch (error) {
      logger.error('Error in addAlias controller:', error);
      next(error);
    }
  }

  /**
   * Get top brands
   * GET /api/v1/brands/top
   */
  async getTopBrands(req, res, next) {
    try {
      const { sort_by = 'product_count', limit = 10 } = req.query;

      const { brands, total } = await this.brandService.getTopBrands(
        sort_by,
        parseInt(limit)
      );

      logger.info('Top brands retrieved', { sortBy: sort_by, limit });

      return successResponse(
        res,
        { brands, count: total },
        'Top brands retrieved successfully'
      );
    } catch (error) {
      logger.error('Error in getTopBrands controller:', error);
      next(error);
    }
  }

  /**
   * Get brands by country
   * GET /api/v1/brands/country/:country
   */
  async getBrandsByCountry(req, res, next) {
    try {
      const { country } = req.params;

      const { brands, total } = await this.brandService.getBrandsByCountry(country);

      logger.info('Brands by country retrieved', { country, count: brands.length });

      return successResponse(
        res,
        { brands, count: total },
        `Brands from ${country} retrieved successfully`
      );
    } catch (error) {
      logger.error('Error in getBrandsByCountry controller:', error);
      next(error);
    }
  }

  /**
   * Get brand statistics
   * GET /api/v1/brands/statistics
   */
  async getStatistics(req, res, next) {
    try {
      const statistics = await this.brandService.getStatistics();

      logger.info('Brand statistics retrieved');

      return successResponse(
        res,
        { statistics },
        'Brand statistics retrieved successfully'
      );
    } catch (error) {
      logger.error('Error in getStatistics controller:', error);
      next(error);
    }
  }

  /**
   * Merge brands
   * POST /api/v1/brands/merge
   */
  async mergeBrands(req, res, next) {
    try {
      const { source_brand_id, target_brand_id } = req.body;

      const { brand } = await this.brandService.mergeBrands(
        source_brand_id,
        target_brand_id
      );

      logger.info('Brands merged', { sourceBrandId: source_brand_id, targetBrandId: target_brand_id });

      return successResponse(
        res,
        { brand },
        'Brands merged successfully'
      );
    } catch (error) {
      logger.error('Error in mergeBrands controller:', error);
      next(error);
    }
  }

  /**
   * Normalize brand name
   * POST /api/v1/brands/normalize
   */
  async normalizeBrand(req, res, next) {
    try {
      const { brand_name, auto_learn = true } = req.body;

      const result = await this.normalizationService.normalizeBrand(
        brand_name,
        { autoLearn: auto_learn }
      );

      logger.info('Brand normalized', {
        original: brand_name,
        normalized: result.normalized,
        confidence: result.confidence
      });

      return successResponse(
        res,
        { result },
        'Brand normalized successfully'
      );
    } catch (error) {
      logger.error('Error in normalizeBrand controller:', error);
      next(error);
    }
  }

  /**
   * Batch normalize brands
   * POST /api/v1/brands/normalize/batch
   */
  async batchNormalize(req, res, next) {
    try {
      const { brand_names, auto_learn = true } = req.body;

      const results = await this.normalizationService.batchNormalize(
        brand_names,
        { autoLearn: auto_learn }
      );

      logger.info('Batch brand normalization completed', {
        totalProcessed: results.totalProcessed,
        matched: results.matched
      });

      return successResponse(
        res,
        results,
        'Batch normalization completed successfully'
      );
    } catch (error) {
      logger.error('Error in batchNormalize controller:', error);
      next(error);
    }
  }

  /**
   * Learn from manual correction
   * POST /api/v1/brands/learn
   */
  async learnFromCorrection(req, res, next) {
    try {
      const { original_name, correct_brand_id } = req.body;

      const result = await this.normalizationService.learnFromCorrection(
        original_name,
        correct_brand_id
      );

      logger.info('Learning from correction', {
        originalName: original_name,
        correctBrandId: correct_brand_id
      });

      return successResponse(
        res,
        { result },
        'Learning completed successfully'
      );
    } catch (error) {
      logger.error('Error in learnFromCorrection controller:', error);
      next(error);
    }
  }

  /**
   * Get brands needing review
   * GET /api/v1/brands/review
   */
  async getBrandsNeedingReview(req, res, next) {
    try {
      const { limit = 50 } = req.query;

      const brands = await this.normalizationService.getBrandsNeedingReview(
        parseInt(limit)
      );

      logger.info('Brands needing review retrieved', { count: brands.length });

      return successResponse(
        res,
        { brands, count: brands.length },
        'Brands needing review retrieved successfully'
      );
    } catch (error) {
      logger.error('Error in getBrandsNeedingReview controller:', error);
      next(error);
    }
  }

  /**
   * Get brand merge suggestions
   * GET /api/v1/brands/suggest-merges
   */
  async suggestMerges(req, res, next) {
    try {
      const { limit = 20 } = req.query;

      const suggestions = await this.normalizationService.suggestMerges(
        parseInt(limit)
      );

      logger.info('Brand merge suggestions retrieved', { count: suggestions.length });

      return successResponse(
        res,
        { suggestions, count: suggestions.length },
        'Merge suggestions retrieved successfully'
      );
    } catch (error) {
      logger.error('Error in suggestMerges controller:', error);
      next(error);
    }
  }

  /**
   * Get normalization statistics
   * GET /api/v1/brands/normalization/statistics
   */
  async getNormalizationStatistics(req, res, next) {
    try {
      const statistics = await this.normalizationService.getStatistics();

      logger.info('Normalization statistics retrieved');

      return successResponse(
        res,
        { statistics },
        'Normalization statistics retrieved successfully'
      );
    } catch (error) {
      logger.error('Error in getNormalizationStatistics controller:', error);
      next(error);
    }
  }
}

module.exports = new BrandController();
