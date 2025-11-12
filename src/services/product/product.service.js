/**
 * Product Service
 * Business logic for product operations
 */

const ProductRepository = require('../../repositories/product.repository');
const { NotFoundError, ValidationError } = require('../../errors');
const { ERROR_CODES } = require('../../constants/error-codes');
const mongoose = require('mongoose');

class ProductService {
  constructor() {
    this.productRepository = new ProductRepository();
  }

  /**
   * Get product by ID
   * @param {string} productId - Product ID
   * @returns {Promise<Object>} Product object
   */
  async getProductById(productId) {
    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      throw new ValidationError(
        'Invalid product ID format',
        ERROR_CODES.INVALID_OBJECT_ID
      );
    }

    const product = await this.productRepository.findById(productId);

    if (!product) {
      throw new NotFoundError(
        'Product not found',
        ERROR_CODES.PRODUCT_NOT_FOUND
      );
    }

    return product;
  }

  /**
   * Get all products with filters
   * @param {Object} filters - Filter criteria
   * @param {Object} options - Pagination and sort options
   * @returns {Promise<Object>} Products and pagination
   */
  async getAllProducts(filters = {}, options = {}) {
    const result = await this.productRepository.findAll(filters, options);

    return {
      products: result.products,
      pagination: result.pagination,
      filtersApplied: this._buildFiltersApplied(filters),
    };
  }

  /**
   * Search products
   * @param {string} searchQuery - Search text
   * @param {Object} filters - Additional filters
   * @param {Object} options - Pagination options
   * @returns {Promise<Object>} Search results
   */
  async searchProducts(searchQuery, filters = {}, options = {}) {
    if (!searchQuery || searchQuery.trim().length === 0) {
      throw new ValidationError(
        'Search query is required',
        ERROR_CODES.MISSING_REQUIRED_FIELD
      );
    }

    const result = await this.productRepository.search(
      searchQuery,
      filters,
      options
    );

    // Generate search suggestions (simple implementation)
    const suggestions = this._generateSearchSuggestions(searchQuery);

    return {
      query: result.query,
      resultsCount: result.resultsCount,
      products: result.products,
      pagination: result.pagination,
      suggestions,
    };
  }

  /**
   * Get similar products
   * @param {string} productId - Product ID
   * @param {number} limit - Number of products
   * @returns {Promise<Object>} Similar products
   */
  async getSimilarProducts(productId, limit = 10) {
    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      throw new ValidationError(
        'Invalid product ID format',
        ERROR_CODES.INVALID_OBJECT_ID
      );
    }

    // Verify product exists
    const product = await this.productRepository.findById(productId);
    if (!product) {
      throw new NotFoundError(
        'Product not found',
        ERROR_CODES.PRODUCT_NOT_FOUND
      );
    }

    const similarProducts = await this.productRepository.findSimilar(
      productId,
      limit
    );

    return {
      productId,
      productName: product.name,
      similarProducts,
    };
  }

  /**
   * Get featured products
   * @param {Object} filters - Filter criteria
   * @param {number} limit - Number of products
   * @returns {Promise<Object>} Featured products
   */
  async getFeaturedProducts(filters = {}, limit = 10) {
    const featuredProducts = await this.productRepository.findFeatured(
      filters,
      limit
    );

    return {
      featuredProducts,
    };
  }

  /**
   * Get trending products
   * @param {Object} filters - Filter criteria
   * @param {string} period - Time period (7d, 30d, etc.)
   * @param {number} limit - Number of products
   * @returns {Promise<Object>} Trending products
   */
  async getTrendingProducts(filters = {}, period = '7d', limit = 20) {
    const trendingProducts = await this.productRepository.findTrending(
      filters,
      limit
    );

    return {
      period: this._formatPeriod(period),
      trendingProducts,
    };
  }

  /**
   * Get best deals
   * @param {Object} filters - Filter criteria
   * @param {number} limit - Number of products
   * @returns {Promise<Object>} Best deals
   */
  async getBestDeals(filters = {}, limit = 20) {
    const deals = await this.productRepository.findDeals(filters, limit);

    return {
      deals,
    };
  }

  /**
   * Get products by category
   * @param {string} categoryId - Category ID
   * @param {Object} filters - Additional filters
   * @param {Object} options - Pagination options
   * @returns {Promise<Object>} Products and pagination
   */
  async getProductsByCategory(categoryId, filters = {}, options = {}) {
    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(categoryId)) {
      throw new ValidationError(
        'Invalid category ID format',
        ERROR_CODES.INVALID_OBJECT_ID
      );
    }

    const result = await this.productRepository.findByCategory(
      categoryId,
      filters,
      options
    );

    return {
      categoryId,
      products: result.products,
      pagination: result.pagination,
    };
  }

  /**
   * Get product price history
   * @param {string} productId - Product ID
   * @param {number} days - Number of days
   * @returns {Promise<Object>} Price history
   */
  async getProductPriceHistory(productId, days = 30) {
    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      throw new ValidationError(
        'Invalid product ID format',
        ERROR_CODES.INVALID_OBJECT_ID
      );
    }

    // Verify product exists
    const product = await this.productRepository.findById(productId);
    if (!product) {
      throw new NotFoundError(
        'Product not found',
        ERROR_CODES.PRODUCT_NOT_FOUND
      );
    }

    const priceHistory = await this.productRepository.getPriceHistory(
      productId,
      days
    );

    return {
      productId,
      productName: product.name,
      currentPrice: product.price,
      currency: product.currency,
      priceHistory,
    };
  }

  /**
   * Get available filters
   * @param {string} categoryId - Optional category ID
   * @returns {Promise<Object>} Available filter options
   */
  async getAvailableFilters(categoryId = null) {
    // Validate ObjectId if provided
    if (categoryId && !mongoose.Types.ObjectId.isValid(categoryId)) {
      throw new ValidationError(
        'Invalid category ID format',
        ERROR_CODES.INVALID_OBJECT_ID
      );
    }

    const filters = await this.productRepository.getAvailableFilters(categoryId);

    return {
      filters,
      appliedCategory: categoryId,
    };
  }

  /**
   * Get all brands
   * @param {string} categoryId - Optional category ID
   * @returns {Promise<Object>} List of brands
   */
  async getAllBrands(categoryId = null) {
    // Validate ObjectId if provided
    if (categoryId && !mongoose.Types.ObjectId.isValid(categoryId)) {
      throw new ValidationError(
        'Invalid category ID format',
        ERROR_CODES.INVALID_OBJECT_ID
      );
    }

    const brands = await this.productRepository.getBrands(categoryId);

    return {
      brands,
      totalBrands: brands.length,
      appliedCategory: categoryId,
    };
  }

  /**
   * Compare multiple products
   * @param {Array<string>} productIds - Array of product IDs to compare
   * @returns {Promise<Object>} Comparison data
   */
  async compareProducts(productIds) {
    // Validate input
    if (!Array.isArray(productIds) || productIds.length < 2) {
      throw new ValidationError(
        'At least 2 product IDs are required for comparison',
        ERROR_CODES.VALIDATION_ERROR
      );
    }

    if (productIds.length > 5) {
      throw new ValidationError(
        'Maximum 5 products can be compared at once',
        ERROR_CODES.VALIDATION_ERROR
      );
    }

    // Validate all product IDs
    const invalidIds = productIds.filter(id => !mongoose.Types.ObjectId.isValid(id));
    if (invalidIds.length > 0) {
      throw new ValidationError(
        'One or more invalid product IDs',
        ERROR_CODES.INVALID_OBJECT_ID
      );
    }

    // Get products
    const products = await this.productRepository.compareProducts(productIds);

    if (products.length === 0) {
      throw new NotFoundError(
        'No products found for comparison',
        ERROR_CODES.PRODUCT_NOT_FOUND
      );
    }

    // Check if all requested products were found
    const foundIds = products.map(p => p._id.toString());
    const notFoundIds = productIds.filter(id => !foundIds.includes(id));

    // Build comparison matrix
    const comparison = this._buildComparisonMatrix(products);

    return {
      products,
      comparison,
      totalProducts: products.length,
      notFound: notFoundIds.length > 0 ? notFoundIds : undefined,
    };
  }

  /**
   * Helper: Build comparison matrix
   * @private
   */
  _buildComparisonMatrix(products) {
    if (products.length === 0) return {};

    const prices = products.map(p => p.price);
    const ratings = products.map(p => p.average_rating || 0);
    const discounts = products.map(p => p.sale_percentage || 0);

    return {
      priceComparison: {
        lowest: Math.min(...prices),
        highest: Math.max(...prices),
        average: (prices.reduce((a, b) => a + b, 0) / prices.length).toFixed(2),
        lowestProduct: products.find(p => p.price === Math.min(...prices))?._id,
        highestProduct: products.find(p => p.price === Math.max(...prices))?._id,
      },
      ratingComparison: {
        highest: Math.max(...ratings),
        lowest: Math.min(...ratings),
        average: (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(2),
        bestRatedProduct: products.find(p => (p.average_rating || 0) === Math.max(...ratings))?._id,
      },
      discountComparison: {
        highest: Math.max(...discounts),
        lowest: Math.min(...discounts),
        average: (discounts.reduce((a, b) => a + b, 0) / discounts.length).toFixed(2),
        bestDealProduct: products.find(p => (p.sale_percentage || 0) === Math.max(...discounts))?._id,
      },
      bestValue: this._calculateBestValue(products),
    };
  }

  /**
   * Helper: Calculate best value product (considering price, rating, and discount)
   * @private
   */
  _calculateBestValue(products) {
    let bestProduct = null;
    let highestScore = 0;

    products.forEach(product => {
      // Calculate value score (normalized)
      const priceScore = 1 - (product.price / Math.max(...products.map(p => p.price)));
      const ratingScore = (product.average_rating || 0) / 5;
      const discountScore = (product.sale_percentage || 0) / 100;

      // Weighted score: 40% price, 40% rating, 20% discount
      const valueScore = (priceScore * 0.4) + (ratingScore * 0.4) + (discountScore * 0.2);

      if (valueScore > highestScore) {
        highestScore = valueScore;
        bestProduct = product._id;
      }
    });

    return {
      productId: bestProduct,
      valueScore: (highestScore * 100).toFixed(2),
    };
  }

  /**
   * Helper: Build filters applied object for response
   * @private
   */
  _buildFiltersApplied(filters) {
    const applied = {};

    if (filters.category) applied.category = filters.category;
    if (filters.brand) applied.brand = filters.brand;
    if (filters.platform) applied.platform = filters.platform;
    if (filters.minPrice || filters.maxPrice) {
      applied.priceRange = `${filters.minPrice || 0}-${filters.maxPrice || '∞'}`;
    }
    if (filters.availability) applied.availability = filters.availability;
    if (filters.condition) applied.condition = filters.condition;
    if (filters.ratingMin) applied.ratingMin = filters.ratingMin;

    return applied;
  }

  /**
   * Helper: Generate search suggestions
   * @private
   */
  _generateSearchSuggestions(query) {
    // Simple implementation - in production, use a proper search suggestion service
    const suggestions = [];
    const words = query.toLowerCase().split(' ');

    // Common Pakistani e-commerce product suffixes
    const suffixes = ['price', 'in pakistan', 'online', 'daraz', 'best'];

    if (words.length === 1) {
      suffixes.forEach(suffix => {
        suggestions.push(`${query} ${suffix}`);
      });
    }

    return suggestions.slice(0, 5);
  }

  /**
   * Helper: Format period string
   * @private
   */
  _formatPeriod(period) {
    const periodMap = {
      '7d': 'Last 7 days',
      '30d': 'Last 30 days',
      '90d': 'Last 90 days',
    };

    return periodMap[period] || 'Last 7 days';
  }
}

module.exports = ProductService;
