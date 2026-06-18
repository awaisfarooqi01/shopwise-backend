/**
 * Product Repository
 * Handles database operations for products
 */

const mongoose = require('mongoose');
const Product = require('../models/product.model');
const { DatabaseError } = require('../errors');
const { ERROR_CODES } = require('../constants/error-codes');
const { logger } = require('../utils/logger');

class ProductRepository {
  /**
   * Find product by ID
   * @param {string} productId - Product ID
   * @returns {Promise<Object>} Product object
   */
  async findById(productId) {
    try {
      return await Product.findById(productId)
        .populate('platform_id', 'name logo base_url')
        .populate('category_id', 'name icon')
        .populate('subcategory_id', 'name');
    } catch (error) {
      logger.error('Error finding product by ID:', error);
      throw new DatabaseError(
        'Error retrieving product',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Find all products with filters and pagination
   * @param {Object} filters - Filter criteria
   * @param {Object} options - Pagination and sort options
   * @returns {Promise<Object>} Products and pagination info
   */
  async findAll(filters = {}, options = {}) {
    try {
      const {
        page = 1,
        limit = 20,
        sortBy = 'createdAt',
        order = 'desc',
      } = options;

      const skip = (page - 1) * limit;
      const sortOrder = order === 'asc' ? 1 : -1;      // Build query
      const query = { is_active: true };      // Apply filters
      if (filters.category) {
        // Only add category filter if it's a valid ObjectId
        if (mongoose.Types.ObjectId.isValid(filters.category)) {
          query.category_id = filters.category;
        } else {
          // If category is a name, search by category_name instead
          query.category_name = new RegExp(filters.category, 'i');
        }
      }

      if (filters.brand) {
        query.brand = new RegExp(filters.brand, 'i');
      }

      if (filters.brandId) {
        if (mongoose.Types.ObjectId.isValid(filters.brandId)) {
          query.brand_id = filters.brandId;
        }
      }

      if (filters.platform) {
        query.platform_name = filters.platform;
      }

      if (filters.minPrice || filters.maxPrice) {
        query.price = {};
        if (filters.minPrice) query.price.$gte = Number(filters.minPrice);
        if (filters.maxPrice) query.price.$lte = Number(filters.maxPrice);
      }

      if (filters.availability) {
        query.availability = filters.availability;
      }

      if (filters.condition) {
        query.condition = filters.condition;
      }

      if (filters.ratingMin) {
        query.average_rating = { $gte: Number(filters.ratingMin) };
      }

      // Execute query
      const [products, totalCount] = await Promise.all([
        Product.find(query)
          .populate('platform_id', 'name logo')
          .populate('category_id', 'name')
          .populate('subcategory_id', 'name')
          .sort({ [sortBy]: sortOrder })
          .skip(skip)
          .limit(limit)
          .lean(),
        Product.countDocuments(query),
      ]);

      return {
        products,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(totalCount / limit),
          totalItems: totalCount,
          itemsPerPage: limit,
          hasNext: page < Math.ceil(totalCount / limit),
          hasPrev: page > 1,
        },
      };
    } catch (error) {
      logger.error('Error finding products:', error);
      throw new DatabaseError(
        'Error retrieving products',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }  /**
   * Search products by text
   * @param {string} searchQuery - Search text
   * @param {Object} filters - Additional filters
   * @param {Object} options - Pagination options
   * @returns {Promise<Object>} Search results
   */
  async search(searchQuery, filters = {}, options = {}) {
    try {
      const {
        page = 1,
        limit = 20,
        sortBy = 'relevance',
        order = 'desc',
      } = options;

      const skip = (page - 1) * limit;
      const sortOrder = order === 'asc' ? 1 : -1;

      // Build query
      const query = {
        is_active: true,
        $text: { $search: searchQuery },
      };

      // Apply additional filters (reused + extended)
      if (filters.category) {
        // Only add category filter if it's a valid ObjectId
        if (mongoose.Types.ObjectId.isValid(filters.category)) {
          query.category_id = filters.category;
        } else {
          // If category is a name, search by category_name instead
          query.category_name = new RegExp(filters.category, 'i');
        }
      }

      if (filters.brand) {
        const brandsList = filters.brand.split(',').filter(Boolean).map(b => b.trim());
        if (brandsList.length > 0) {
          const brandRegexes = brandsList.map(b => new RegExp(`^${b}$`, 'i'));
          query.brand = { $in: brandRegexes };
        }
      }

      if (filters.brandId) {
        if (mongoose.Types.ObjectId.isValid(filters.brandId)) {
          query.brand_id = filters.brandId;
        }
      }

      if (filters.platform) {
        query.platform_name = filters.platform;
      }

      if (Array.isArray(filters.platformIds) && filters.platformIds.length > 0) {
        const validPlatformIds = filters.platformIds
          .filter((id) => mongoose.Types.ObjectId.isValid(id))
          .map((id) => new mongoose.Types.ObjectId(id));

        if (validPlatformIds.length > 0) {
          query.platform_id = { $in: validPlatformIds };
        }
      }

      const minPrice = filters.minPrice ?? filters.priceMin;
      const maxPrice = filters.maxPrice ?? filters.priceMax;
      if (minPrice || maxPrice) {
        query.price = {};
        if (minPrice) query.price.$gte = Number(minPrice);
        if (maxPrice) query.price.$lte = Number(maxPrice);
      }

      if (filters.availability) {
        query.availability = filters.availability;
      }

      if (filters.condition) {
        query.condition = filters.condition;
      }

      if (filters.ratingMin) {
        query.average_rating = { $gte: Number(filters.ratingMin) };
      }

      if (filters.ratingMax) {
        query.average_rating = query.average_rating || {};
        query.average_rating.$lte = Number(filters.ratingMax);
      }

      if (filters.reviewCountMin) {
        query.review_count = { $gte: Number(filters.reviewCountMin) };
      }

      // Build sort based on sortBy and order
      let sort;
      if (sortBy === 'relevance') {
        sort = { score: { $meta: 'textScore' } };
      } else if (sortBy === 'price') {
        sort = { price: sortOrder };
      } else if (sortBy === 'rating' || sortBy === 'average_rating') {
        sort = { average_rating: sortOrder };
      } else if (sortBy === 'reviewCount' || sortBy === 'review_count') {
        sort = { review_count: sortOrder };
      } else if (sortBy === 'name') {
        sort = { name: sortOrder };
      } else if (sortBy === 'totalCost') {
        sort = { 'computed_scores.totalCost': sortOrder };
      } else if (sortBy === 'qualityIndex') {
        sort = { 'computed_scores.qualityIndex': sortOrder };
      } else if (sortBy === 'trust') {
        sort = { 'computed_scores.trust': sortOrder };
      } else if (sortBy === 'convenience') {
        sort = { 'computed_scores.convenience': sortOrder };
      } else if (sortBy === 'createdAt' || sortBy === 'newest') {
        sort = { createdAt: sortOrder };
      } else if (sortBy === 'discount') {
        sort = { sale_percentage: sortOrder };
      } else if (sortBy === 'popularity') {
        sort = { review_count: sortOrder }; // Using review_count as popularity metric
      } else {
        sort = { [sortBy]: sortOrder };
      }

      // Add text score for relevance sorting
      const projection = sortBy === 'relevance'
        ? { score: { $meta: 'textScore' } }
        : {};

      const [products, totalCount] = await Promise.all([
        Product.find(query, projection)
          .populate('platform_id', 'name logo trust_score')
          .populate('category_id', 'name')
          .sort(sort)
          .skip(skip)
          .limit(limit)
          .lean(),
        Product.countDocuments(query),
      ]);

      return {
        query: searchQuery,
        resultsCount: totalCount,
        products,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(totalCount / limit),
          totalItems: totalCount,
          itemsPerPage: limit,
          hasNext: page < Math.ceil(totalCount / limit),
          hasPrev: page > 1,
        },
      };
    } catch (error) {
      logger.error('Error searching products:', error);
      throw new DatabaseError(
        'Error searching products',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Search products using vector embeddings (semantic search)
   * @param {Array<number>} queryVector - 384 dimensions vector
   * @param {Object} filters - Filtering options
   * @param {Object} options - Pagination options
   * @returns {Promise<Object>} Search results
   */
  async searchSemantic(queryVector, filters = {}, options = {}) {
    try {
      const {
        page = 1,
        limit = 20,
        sortBy = 'relevance',
        order = 'desc',
      } = options;

      const skip = (page - 1) * limit;
      const sortOrder = order === 'asc' ? 1 : -1;

      // Build filters for subsequent $match stage
      const matchStage = { is_active: true };

      if (filters.category) {
        if (mongoose.Types.ObjectId.isValid(filters.category)) {
          matchStage.category_id = new mongoose.Types.ObjectId(filters.category);
        } else {
          matchStage.category_name = new RegExp(filters.category, 'i');
        }
      }

      if (filters.brand) {
        const brandsList = filters.brand.split(',').filter(Boolean).map(b => b.trim());
        if (brandsList.length > 0) {
          const brandRegexes = brandsList.map(b => new RegExp(`^${b}$`, 'i'));
          matchStage.brand = { $in: brandRegexes };
        }
      }

      if (filters.brandId) {
        if (mongoose.Types.ObjectId.isValid(filters.brandId)) {
          matchStage.brand_id = new mongoose.Types.ObjectId(filters.brandId);
        }
      }

      if (filters.platform) {
        matchStage.platform_name = filters.platform;
      }

      if (Array.isArray(filters.platformIds) && filters.platformIds.length > 0) {
        const validPlatformIds = filters.platformIds
          .filter((id) => mongoose.Types.ObjectId.isValid(id))
          .map((id) => new mongoose.Types.ObjectId(id));

        if (validPlatformIds.length > 0) {
          matchStage.platform_id = { $in: validPlatformIds };
        }
      }

      const minPrice = filters.minPrice ?? filters.priceMin;
      const maxPrice = filters.maxPrice ?? filters.priceMax;
      if (minPrice || maxPrice) {
        matchStage.price = {};
        if (minPrice) matchStage.price.$gte = Number(minPrice);
        if (maxPrice) matchStage.price.$lte = Number(maxPrice);
      }

      if (filters.availability) {
        matchStage.availability = filters.availability;
      }

      if (filters.condition) {
        matchStage.condition = filters.condition;
      }

      if (filters.ratingMin) {
        matchStage.average_rating = { $gte: Number(filters.ratingMin) };
      }

      if (filters.ratingMax) {
        matchStage.average_rating = matchStage.average_rating || {};
        matchStage.average_rating.$lte = Number(filters.ratingMax);
      }

      if (filters.reviewCountMin) {
        matchStage.review_count = { $gte: Number(filters.reviewCountMin) };
      }

      // Build sort
      let sort = {};
      if (sortBy === 'relevance') {
        sort = { score: -1 }; // Sort by cosine similarity searchScore
      } else if (sortBy === 'price') {
        sort = { price: sortOrder };
      } else if (sortBy === 'rating' || sortBy === 'average_rating') {
        sort = { average_rating: sortOrder };
      } else if (sortBy === 'reviewCount' || sortBy === 'review_count') {
        sort = { review_count: sortOrder };
      } else if (sortBy === 'name') {
        sort = { name: sortOrder };
      } else if (sortBy === 'totalCost') {
        sort = { 'computed_scores.totalCost': sortOrder };
      } else if (sortBy === 'qualityIndex') {
        sort = { 'computed_scores.qualityIndex': sortOrder };
      } else if (sortBy === 'trust') {
        sort = { 'computed_scores.trust': sortOrder };
      } else if (sortBy === 'convenience') {
        sort = { 'computed_scores.convenience': sortOrder };
      } else if (sortBy === 'createdAt' || sortBy === 'newest') {
        sort = { createdAt: sortOrder };
      } else if (sortBy === 'discount') {
        sort = { sale_percentage: sortOrder };
      } else if (sortBy === 'popularity') {
        sort = { review_count: sortOrder };
      } else {
        sort = { [sortBy]: sortOrder };
      }

      // MongoDB Aggregation Pipeline
      const pipeline = [
        {
          $vectorSearch: {
            index: "vector_index",
            path: "vector_embeddings",
            queryVector: queryVector,
            numCandidates: 200, // Look at top 200 vectors
            limit: 100 // Pass top 100 vectors to $match stage
          }
        },
        {
          $match: matchStage
        },
        {
          $addFields: {
            score: { $meta: "vectorSearchScore" }
          }
        },
        {
          $sort: sort
        }
      ];

      // Execute pipeline
      const allResults = await Product.aggregate(pipeline);
      
      // Populate references
      const populatedResults = await Product.populate(allResults, [
        { path: 'platform_id', select: 'name logo trust_score' },
        { path: 'category_id', select: 'name' }
      ]);

      const paginatedProducts = populatedResults.slice(skip, skip + limit);
      const totalCount = populatedResults.length;

      return {
        resultsCount: totalCount,
        products: paginatedProducts,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(totalCount / limit),
          totalItems: totalCount,
          itemsPerPage: limit,
          hasNext: page < Math.ceil(totalCount / limit),
          hasPrev: page > 1,
        },
      };
    } catch (error) {
      logger.error('Error executing semantic vector search:', error);
      throw new DatabaseError(
        'Error executing semantic search',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Get product counts grouped by platform, matching all filters except platform filters.
   * Used for facet counting on the search page.
   * @param {string} searchQuery - Search query text
   * @param {Array<number>} queryVector - Optional search vector for semantic search
   * @param {Object} filters - Search filters (excluding platform filters)
   * @param {boolean} isSemantic - Whether semantic search is active
   * @returns {Promise<Array>} Platform counts list
   */
  async getPlatformCounts(searchQuery, queryVector, filters = {}, isSemantic = false) {
    try {
      const matchStage = { is_active: true };

      if (filters.category) {
        if (mongoose.Types.ObjectId.isValid(filters.category)) {
          matchStage.category_id = new mongoose.Types.ObjectId(filters.category);
        } else {
          matchStage.category_name = new RegExp(filters.category, 'i');
        }
      }

      if (filters.brand) {
        matchStage.brand = new RegExp(filters.brand, 'i');
      }

      if (filters.brandId) {
        if (mongoose.Types.ObjectId.isValid(filters.brandId)) {
          matchStage.brand_id = new mongoose.Types.ObjectId(filters.brandId);
        }
      }

      const minPrice = filters.minPrice ?? filters.priceMin;
      const maxPrice = filters.maxPrice ?? filters.priceMax;
      if (minPrice || maxPrice) {
        matchStage.price = {};
        if (minPrice) matchStage.price.$gte = Number(minPrice);
        if (maxPrice) matchStage.price.$lte = Number(maxPrice);
      }

      if (filters.availability) {
        matchStage.availability = filters.availability;
      }

      if (filters.condition) {
        matchStage.condition = filters.condition;
      }

      if (filters.ratingMin) {
        matchStage.average_rating = { $gte: Number(filters.ratingMin) };
      }

      if (filters.ratingMax) {
        matchStage.average_rating = matchStage.average_rating || {};
        matchStage.average_rating.$lte = Number(filters.ratingMax);
      }

      if (filters.reviewCountMin) {
        matchStage.review_count = { $gte: Number(filters.reviewCountMin) };
      }

      const pipeline = [];
      if (isSemantic && Array.isArray(queryVector) && queryVector.length === 384) {
        pipeline.push({
          $vectorSearch: {
            index: "vector_index",
            path: "vector_embeddings",
            queryVector: queryVector,
            numCandidates: 200,
            limit: 200
          }
        });
      } else {
        matchStage.$text = { $search: searchQuery };
      }

      pipeline.push({ $match: matchStage });
      pipeline.push({
        $group: {
          _id: "$platform_id",
          count: { $sum: 1 }
        }
      });

      const results = await Product.aggregate(pipeline);
      
      const populated = await Product.populate(results.map(r => ({ platform_id: r._id, count: r.count })), {
        path: 'platform_id',
        select: 'name'
      });

      return populated
        .map(p => ({
          id: p.platform_id?._id ? String(p.platform_id._id) : null,
          name: p.platform_id?.name || null,
          count: p.count || 0
        }))
        .filter(p => p.id);
    } catch (error) {
      logger.error('Error getting platform counts:', error);
      return [];
    }
  }

  /**
   * Get product counts grouped by brand, matching all filters except brand filters.
   * Used for facet counting on the search page.
   * @param {string} searchQuery - Search query text
   * @param {Array<number>} queryVector - Optional search vector for semantic search
   * @param {Object} filters - Search filters (excluding brand filters)
   * @param {boolean} isSemantic - Whether semantic search is active
   * @returns {Promise<Array>} Brand counts list
   */
  async getBrandCounts(searchQuery, queryVector, filters = {}, isSemantic = false) {
    try {
      const matchStage = { is_active: true };

      if (filters.category) {
        if (mongoose.Types.ObjectId.isValid(filters.category)) {
          matchStage.category_id = new mongoose.Types.ObjectId(filters.category);
        } else {
          matchStage.category_name = new RegExp(filters.category, 'i');
        }
      }

      if (filters.platform) {
        matchStage.platform_name = filters.platform;
      }

      if (Array.isArray(filters.platformIds) && filters.platformIds.length > 0) {
        const validPlatformIds = filters.platformIds
          .filter((id) => mongoose.Types.ObjectId.isValid(id))
          .map((id) => new mongoose.Types.ObjectId(id));

        if (validPlatformIds.length > 0) {
          matchStage.platform_id = { $in: validPlatformIds };
        }
      }

      const minPrice = filters.minPrice ?? filters.priceMin;
      const maxPrice = filters.maxPrice ?? filters.priceMax;
      if (minPrice || maxPrice) {
        matchStage.price = {};
        if (minPrice) matchStage.price.$gte = Number(minPrice);
        if (maxPrice) matchStage.price.$lte = Number(maxPrice);
      }

      if (filters.availability) {
        matchStage.availability = filters.availability;
      }

      if (filters.condition) {
        matchStage.condition = filters.condition;
      }

      if (filters.ratingMin) {
        matchStage.average_rating = { $gte: Number(filters.ratingMin) };
      }

      if (filters.ratingMax) {
        matchStage.average_rating = matchStage.average_rating || {};
        matchStage.average_rating.$lte = Number(filters.ratingMax);
      }

      if (filters.reviewCountMin) {
        matchStage.review_count = { $gte: Number(filters.reviewCountMin) };
      }

      const pipeline = [];
      if (isSemantic && Array.isArray(queryVector) && queryVector.length === 384) {
        pipeline.push({
          $vectorSearch: {
            index: "vector_index",
            path: "vector_embeddings",
            queryVector: queryVector,
            numCandidates: 200,
            limit: 200
          }
        });
      } else {
        matchStage.$text = { $search: searchQuery };
      }

      pipeline.push({ $match: matchStage });
      pipeline.push({
        $group: {
          _id: "$brand",
          count: { $sum: 1 }
        }
      });
      pipeline.push({
        $match: {
          _id: { $nin: [null, ''] }
        }
      });
      pipeline.push({
        $sort: { count: -1 }
      });

      const results = await Product.aggregate(pipeline);
      
      return results.map(r => ({
        name: r._id,
        count: r.count
      }));
    } catch (error) {
      logger.error('Error getting brand counts:', error);
      return [];
    }
  }

  /**
   * Find similar products
   * @param {string} productId - Product ID
   * @param {number} limit - Number of similar products
   * @returns {Promise<Array>} Similar products
   */
  async findSimilar(productId, limit = 10) {
    try {
      const product = await Product.findById(productId);
      if (!product) return [];

      // Find products in same category/subcategory with similar price range
      const priceRange = product.price * 0.2; // 20% price range

      return await Product.find({
        _id: { $ne: productId },
        is_active: true,
        $or: [
          { category_id: product.category_id },
          { subcategory_id: product.subcategory_id },
        ],
        price: {
          $gte: product.price - priceRange,
          $lte: product.price + priceRange,
        },
      })
        .populate('platform_id', 'name logo')
        .sort({ average_rating: -1 })
        .limit(limit)
        .lean();
    } catch (error) {
      logger.error('Error finding similar products:', error);
      throw new DatabaseError(
        'Error finding similar products',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Find featured products
   * @param {Object} filters - Filter criteria
   * @param {number} limit - Number of products
   * @returns {Promise<Array>} Featured products
   */  async findFeatured(filters = {}, limit = 10) {
    try {
      const query = { is_active: true };      if (filters.category) {
        // Only add category filter if it's a valid ObjectId
        if (mongoose.Types.ObjectId.isValid(filters.category)) {
          query.category_id = filters.category;
        } else {
          // If category is a name, search by category_name instead
          query.category_name = new RegExp(filters.category, 'i');
        }
      }

      // Featured products: high rating, many reviews, good discount
      return await Product.find(query)
        .where('average_rating').gte(4.0)
        .where('review_count').gte(10)
        .populate('platform_id', 'name logo')
        .populate('category_id', 'name')
        .sort({ sale_percentage: -1, average_rating: -1 })
        .limit(limit)
        .lean();
    } catch (error) {
      logger.error('Error finding featured products:', error);
      throw new DatabaseError(
        'Error finding featured products',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Find trending products
   * @param {Object} filters - Filter criteria
   * @param {number} limit - Number of products
   * @returns {Promise<Array>} Trending products
   */  async findTrending(filters = {}, limit = 20) {
    try {
      const query = { is_active: true };      if (filters.category) {
        // Only add category filter if it's a valid ObjectId
        if (mongoose.Types.ObjectId.isValid(filters.category)) {
          query.category_id = filters.category;
        } else {
          // If category is a name, search by category_name instead
          query.category_name = new RegExp(filters.category, 'i');
        }
      }

      // Get recently updated products with high ratings
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      return await Product.find(query)
        .where('updatedAt').gte(sevenDaysAgo)
        .where('average_rating').gte(4.0)
        .populate('platform_id', 'name logo')
        .populate('category_id', 'name')
        .sort({ review_count: -1, average_rating: -1 })
        .limit(limit)
        .lean();
    } catch (error) {
      logger.error('Error finding trending products:', error);
      throw new DatabaseError(
        'Error finding trending products',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Find best deals (products with highest discounts)
   * @param {Object} filters - Filter criteria
   * @param {number} limit - Number of products
   * @returns {Promise<Array>} Best deal products
   */
  async findDeals(filters = {}, limit = 20) {
    try {
      const query = { 
        is_active: true,
        sale_percentage: { $gt: 0 }, // Must have a discount
      };

      if (filters.category) {
        // Only add category filter if it's a valid ObjectId
        if (mongoose.Types.ObjectId.isValid(filters.category)) {
          query.category_id = filters.category;
        } else {
          // If category is a name, search by category_name instead
          query.category_name = new RegExp(filters.category, 'i');
        }
      }

      if (filters.minDiscount) {
        query.sale_percentage.$gte = Number(filters.minDiscount);
      }

      // Find products with best discounts and good ratings
      return await Product.find(query)
        .where('average_rating').gte(3.5) // Only include reasonably rated products
        .populate('platform_id', 'name logo')
        .populate('category_id', 'name')
        .sort({ sale_percentage: -1, average_rating: -1 }) // Best discount first
        .limit(limit)
        .lean();
    } catch (error) {
      logger.error('Error finding deals:', error);
      throw new DatabaseError(
        'Error finding deals',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Get products by category
   * @param {string} categoryId - Category ID
   * @param {Object} filters - Additional filters
   * @param {Object} options - Pagination options
   * @returns {Promise<Object>} Products and pagination
   */
  async findByCategory(categoryId, filters = {}, options = {}) {
    try {
      const {
        page = 1,
        limit = 20,
        sortBy = 'createdAt',
        order = 'desc',
      } = options;

      const skip = (page - 1) * limit;
      const sortOrder = order === 'asc' ? 1 : -1;

      const query = {
        is_active: true,
        category_id: categoryId,
      };

      // Apply additional filters
      if (filters.brand) {
        query.brand = new RegExp(filters.brand, 'i');
      }

      if (filters.minPrice || filters.maxPrice) {
        query.price = {};
        if (filters.minPrice) query.price.$gte = Number(filters.minPrice);
        if (filters.maxPrice) query.price.$lte = Number(filters.maxPrice);
      }

      const [products, totalCount] = await Promise.all([
        Product.find(query)
          .populate('platform_id', 'name logo')
          .sort({ [sortBy]: sortOrder })
          .skip(skip)
          .limit(limit)
          .lean(),
        Product.countDocuments(query),
      ]);

      return {
        products,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(totalCount / limit),
          totalItems: totalCount,
          itemsPerPage: limit,
          hasNext: page < Math.ceil(totalCount / limit),
          hasPrev: page > 1,
        },
      };
    } catch (error) {
      logger.error('Error finding products by category:', error);
      throw new DatabaseError(
        'Error retrieving category products',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }  /**
   * Get product price history
   * @param {string} productId - Product ID
   * @param {number} days - Number of days of history (not yet implemented)
   * @returns {Promise<Array>} Price history
   */
  async getPriceHistory(productId /* , days = 30 */) {
    try {
      // TODO: Implement when SaleHistory model integration is ready
      // For now, return empty array with productId to avoid unused param warning
      logger.info(`Price history requested for product: ${productId}`);
      return [];
    } catch (error) {
      logger.error('Error getting price history:', error);
      throw new DatabaseError(
        'Error retrieving price history',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Get available filter options
   * @param {string} categoryId - Optional category ID to filter
   * @returns {Promise<Object>} Available filter options
   */
  async getAvailableFilters(categoryId = null) {
    try {
      const query = { is_active: true };
      if (categoryId) {
        query.category_id = categoryId;
      }

      // Get distinct values for various filter options
      const [brands, platforms, categories, priceRange, conditions, availabilityOptions] = await Promise.all([
        // Get unique brands
        Product.distinct('brand', query),
        
        // Get unique platforms with their info
        Product.find(query)
          .distinct('platform_id')
          .then(ids => Product.populate(ids.map(id => ({ platform_id: id })), {
            path: 'platform_id',
            select: 'name logo'
          }))
          .then(populated => populated.map(p => p.platform_id).filter(Boolean)),
        
        // Get categories (if not filtering by category)
        categoryId ? Promise.resolve([]) : Product.find(query)
          .distinct('category_id')
          .then(ids => Product.populate(ids.map(id => ({ category_id: id })), {
            path: 'category_id',
            select: 'name icon'
          }))
          .then(populated => populated.map(c => c.category_id).filter(Boolean)),
        
        // Get price range
        Product.aggregate([
          { $match: query },
          {
            $group: {
              _id: null,
              minPrice: { $min: '$price' },
              maxPrice: { $max: '$price' },
              avgPrice: { $avg: '$price' }
            }
          }
        ]),
        
        // Get unique conditions
        Product.distinct('condition', query),
        
        // Get unique availability statuses
        Product.distinct('availability', query)
      ]);

      return {
        brands: brands.filter(Boolean).sort(),
        platforms: platforms,
        categories: categories,
        priceRange: priceRange[0] || { minPrice: 0, maxPrice: 0, avgPrice: 0 },
        conditions: conditions.filter(Boolean),
        availability: availabilityOptions.filter(Boolean),
        ratingRange: { min: 0, max: 5 }
      };
    } catch (error) {
      logger.error('Error getting available filters:', error);
      throw new DatabaseError(
        'Error retrieving available filters',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }
  /**
   * Get all brands with product counts
   * @param {string} categoryId - Optional category ID to filter
   * @returns {Promise<Array>} List of brands with product counts
   */
  async getBrands(categoryId = null) {
    try {
      const matchQuery = { is_active: true };
      if (categoryId) {
        matchQuery.category_id = mongoose.Types.ObjectId(categoryId);
      }

      const brands = await Product.aggregate([
        { $match: matchQuery },
        {
          $group: {
            _id: '$brand',
            productCount: { $sum: 1 },
            avgPrice: { $avg: '$price' },
            minPrice: { $min: '$price' },
            maxPrice: { $max: '$price' },
            avgRating: { $avg: '$average_rating' }
          }
        },
        {
          $match: {
            _id: { $nin: [null, ''] } // Filter out null or empty brands
          }
        },
        {
          $project: {
            _id: 0,
            name: '$_id',
            productCount: 1,
            priceRange: {
              min: { $round: ['$minPrice', 0] },
              max: { $round: ['$maxPrice', 0] },
              avg: { $round: ['$avgPrice', 0] }
            },
            avgRating: { $round: ['$avgRating', 1] }
          }
        },
        { $sort: { productCount: -1, name: 1 } }
      ]);

      return brands;
    } catch (error) {
      logger.error('Error getting brands:', error);
      throw new DatabaseError(
        'Error retrieving brands',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Compare multiple products
   * @param {Array<string>} productIds - Array of product IDs to compare
   * @returns {Promise<Array>} Array of products with comparison data
   */
  async compareProducts(productIds) {
    try {
      const products = await Product.find({
        _id: { $in: productIds },
        is_active: true
      })
        .populate('platform_id', 'name logo base_url trust_score')
        .populate('category_id', 'name icon')
        .populate('subcategory_id', 'name')
        .lean();

      // Return products in the same order as requested
      return productIds.map(id => 
        products.find(p => p._id.toString() === id.toString())
      ).filter(Boolean); // Filter out any null/undefined entries
    } catch (error) {
      logger.error('Error comparing products:', error);
      throw new DatabaseError(
        'Error comparing products',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Create new product
   * @param {Object} productData - Product data
   * @returns {Promise<Object>} Created product
   */
  async create(productData) {
    try {
      const product = await Product.create(productData);
      return product.toObject();
    } catch (error) {
      logger.error('Error creating product:', error);
      throw new DatabaseError(
        'Error creating product',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Update product
   * @param {string} productId - Product ID
   * @param {Object} updateData - Update data
   * @returns {Promise<Object>} Updated product
   */
  async update(productId, updateData) {
    try {
      const product = await Product.findByIdAndUpdate(
        productId,
        updateData,
        { new: true, runValidators: true }
      );
      return product;
    } catch (error) {
      logger.error('Error updating product:', error);
      throw new DatabaseError(
        'Error updating product',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Delete product (soft delete)
   * @param {string} productId - Product ID
   * @returns {Promise<Object>} Deleted product
   */
  async delete(productId) {
    try {
      return await Product.findByIdAndUpdate(
        productId,
        { is_active: false },
        { new: true }
      );
    } catch (error) {
      logger.error('Error deleting product:', error);
      throw new DatabaseError(
        'Error deleting product',
        ERROR_CODES.DATABASE_ERROR
      );
    }
  }

  /**
   * Find products by platform
   * @param {string} platformId - Platform ID
   * @param {Object} options - Pagination and sort options
   * @returns {Promise<Object>} Products and pagination info
   */
  async findByPlatform(platformId, options = {}) {
    try {
      const {
        page = 1,
        limit = 20,
        sortBy = 'createdAt',
        order = 'desc',
      } = options;

      const skip = (page - 1) * limit;
      const sortOrder = order === 'asc' ? 1 : -1;

      // Build query
      const query = {
        is_active: true,
        platform_id: platformId,
      };

      // Execute query
      const [products, totalCount] = await Promise.all([
        Product.find(query)
          .populate('platform_id', 'name logo_url')
          .populate('category_id', 'name')
          .populate('subcategory_id', 'name')
          .sort({ [sortBy]: sortOrder })
          .skip(skip)
          .limit(limit)
          .lean(),
        Product.countDocuments(query),
      ]);

      return {
        products,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: totalCount,
          pages: Math.ceil(totalCount / limit),
        },
      };
    } catch (error) {
      logger.error('Error finding products by platform:', error);
      throw new DatabaseError(
        'Error retrieving products by platform',
        ERROR_CODES.DATABASE_ERROR
      );    }
  }
}

module.exports = new ProductRepository();
