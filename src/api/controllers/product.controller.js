/**
 * Product Controller
 * Handles HTTP requests for product operations
 */

const ProductService = require('../../services/product/product.service');
const { successResponse } = require('../../utils/response');
const { logger } = require('../../utils/logger');

class ProductController {
  constructor() {
    this.productService = new ProductService();
  }

  /**
   * Get all products with filters
   * GET /api/v1/products
   */  async getAllProducts(req, res, next) {
    try {
      const filters = {
        category: req.query.category,
        brand: req.query.brand,
        brandId: req.query.brand_id,
        platform: req.query.platform,
        minPrice: req.query.min_price,
        maxPrice: req.query.max_price,
        availability: req.query.availability,
        condition: req.query.condition,
        ratingMin: req.query.rating_min,
      };

      const options = {
        page: parseInt(req.query.page) || 1,
        limit: parseInt(req.query.limit) || 20,
        sortBy: req.query.sort_by || 'createdAt',
        order: req.query.order || 'desc',
      };

      const result = await this.productService.getAllProducts(filters, options);

      logger.info('Products retrieved successfully', {
        count: result.products.length,
        page: options.page,
      });

      return successResponse(
        res,
        result,
        'Products retrieved successfully'
      );
    } catch (error) {
      logger.error('Error in getAllProducts controller:', error);
      next(error);
    }
  }

  /**
   * Get product by ID
   * GET /api/v1/products/:id
   */
  async getProductById(req, res, next) {
    try {
      const { id } = req.params;
      const product = await this.productService.getProductById(id);

      logger.info(`Product retrieved: ${id}`);

      return successResponse(
        res,
        { product },
        'Product retrieved successfully'
      );
    } catch (error) {
      logger.error('Error in getProductById controller:', error);
      next(error);
    }
  }
  /**
   * Search products
   * GET /api/v1/products/search
   */
  async searchProducts(req, res, next) {
    try {
      const searchQuery = req.query.q;

      const filters = {
        category: req.query.category,
        brand: req.query.brand,
        brandId: req.query.brand_id,
        platform: req.query.platform,
        minPrice: req.query.min_price,
        maxPrice: req.query.max_price,
        availability: req.query.availability,
        condition: req.query.condition,
        ratingMin: req.query.rating_min,
      };

      const options = {
        page: parseInt(req.query.page) || 1,
        limit: parseInt(req.query.limit) || 20,
        sortBy: req.query.sort_by || 'relevance',
        order: req.query.order || 'desc',
      };

      const result = await this.productService.searchProducts(
        searchQuery,
        filters,
        options
      );

      logger.info('Product search completed', {
        query: searchQuery,
        resultsCount: result.resultsCount,
      });

      return successResponse(
        res,
        result,
        'Search completed successfully'
      );
    } catch (error) {
      logger.error('Error in searchProducts controller:', error);
      next(error);
    }
  }

  /**
   * Get similar products
   * GET /api/v1/products/:id/similar
   */
  async getSimilarProducts(req, res, next) {
    try {
      const { id } = req.params;
      const limit = parseInt(req.query.limit) || 10;

      const result = await this.productService.getSimilarProducts(id, limit);

      logger.info(`Similar products retrieved for: ${id}`);

      return successResponse(
        res,
        result,
        'Similar products retrieved successfully'
      );
    } catch (error) {
      logger.error('Error in getSimilarProducts controller:', error);
      next(error);
    }
  }

  /**
   * Get featured products
   * GET /api/v1/products/featured
   */
  async getFeaturedProducts(req, res, next) {
    try {
      const filters = {
        category: req.query.category,
      };

      const limit = parseInt(req.query.limit) || 10;

      const result = await this.productService.getFeaturedProducts(filters, limit);

      logger.info('Featured products retrieved', {
        count: result.featuredProducts.length,
      });

      return successResponse(
        res,
        result,
        'Featured products retrieved successfully'
      );
    } catch (error) {
      logger.error('Error in getFeaturedProducts controller:', error);
      next(error);
    }
  }

  /**
   * Get trending products
   * GET /api/v1/products/trending
   */
  async getTrendingProducts(req, res, next) {
    try {
      const filters = {
        category: req.query.category,
      };

      const period = req.query.period || '7d';
      const limit = parseInt(req.query.limit) || 20;

      const result = await this.productService.getTrendingProducts(
        filters,
        period,
        limit
      );

      logger.info('Trending products retrieved', {
        period,
        count: result.trendingProducts.length,
      });

      return successResponse(
        res,
        result,
        'Trending products retrieved successfully'
      );
    } catch (error) {
      logger.error('Error in getTrendingProducts controller:', error);
      next(error);
    }
  }

  /**
   * Get best deals
   * GET /api/v1/products/deals
   */
  async getBestDeals(req, res, next) {
    try {
      const filters = {
        category: req.query.category,
        minDiscount: req.query.min_discount,
      };

      const limit = parseInt(req.query.limit) || 20;

      const result = await this.productService.getBestDeals(filters, limit);

      logger.info('Best deals retrieved', {
        count: result.deals.length,
      });

      return successResponse(
        res,
        result,
        'Best deals retrieved successfully'
      );
    } catch (error) {
      logger.error('Error in getBestDeals controller:', error);
      next(error);
    }
  }

  /**
   * Get products by category
   * GET /api/v1/categories/:categoryId/products
   */
  async getProductsByCategory(req, res, next) {
    try {
      const { categoryId } = req.params;

      const filters = {
        brand: req.query.brand,
        minPrice: req.query.min_price,
        maxPrice: req.query.max_price,
      };

      const options = {
        page: parseInt(req.query.page) || 1,
        limit: parseInt(req.query.limit) || 20,
        sortBy: req.query.sort_by || 'createdAt',
        order: req.query.order || 'desc',
      };

      const result = await this.productService.getProductsByCategory(
        categoryId,
        filters,
        options
      );

      logger.info('Category products retrieved', {
        categoryId,
        count: result.products.length,
      });

      return successResponse(
        res,
        result,
        'Category products retrieved successfully'
      );
    } catch (error) {
      logger.error('Error in getProductsByCategory controller:', error);
      next(error);
    }
  }

  /**
   * Get product price history
   * GET /api/v1/products/:id/price-history
   */
  async getProductPriceHistory(req, res, next) {
    try {
      const { id } = req.params;
      const days = parseInt(req.query.days) || 30;

      const result = await this.productService.getProductPriceHistory(id, days);

      logger.info(`Price history retrieved for product: ${id}`, {
        days,
      });

      return successResponse(
        res,
        result,
        'Price history retrieved successfully'
      );
    } catch (error) {
      logger.error('Error in getProductPriceHistory controller:', error);
      next(error);
    }
  }

  /**
   * Get available filters
   * GET /api/v1/products/filters
   */
  async getAvailableFilters(req, res, next) {
    try {
      const categoryId = req.query.category || null;

      const result = await this.productService.getAvailableFilters(categoryId);

      logger.info('Available filters retrieved', {
        categoryId,
      });

      return successResponse(
        res,
        result,
        'Available filters retrieved successfully'
      );
    } catch (error) {
      logger.error('Error in getAvailableFilters controller:', error);
      next(error);
    }
  }

  /**
   * Get all brands
   * GET /api/v1/products/brands
   */
  async getAllBrands(req, res, next) {
    try {
      const categoryId = req.query.category || null;

      const result = await this.productService.getAllBrands(categoryId);

      logger.info('Brands retrieved', {
        categoryId,
        count: result.totalBrands,
      });

      return successResponse(
        res,
        result,
        'Brands retrieved successfully'
      );
    } catch (error) {
      logger.error('Error in getAllBrands controller:', error);
      next(error);
    }
  }  /**
   * Compare products
   * POST /api/v1/products/compare
   */
  async compareProducts(req, res, next) {
    try {
      const { product_ids } = req.body;

      const result = await this.productService.compareProducts(product_ids);

      logger.info('Products compared', {
        productCount: result.totalProducts,
      });

      return successResponse(
        res,
        result,
        'Products compared successfully'
      );
    } catch (error) {
      logger.error('Error in compareProducts controller:', error);
      next(error);
    }
  }
}

module.exports = new ProductController();
