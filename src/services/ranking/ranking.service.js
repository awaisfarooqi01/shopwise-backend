/**
 * RankingService
 *
 * Implements the MCDM ranking engine pipeline described in `docs/MCDM-ranking-engine.md`:
 * Search → Limit (≤200) → Criteria (precomputed) → Weights (Default/User/CRITIC)
 * → Normalize → TOPSIS → Score → Explain → Respond
 */

const productRepository = require("../../repositories/product.repository");
const WeightsService = require("../weights.service");
const ExplanationService = require("../explanation.service");
const { topsis } = require("../../utils/topsis");
const { ValidationError } = require("../../errors");
const { ERROR_CODES } = require("../../constants/error-codes");
const { logger } = require("../../utils/logger");
const mongoose = require("mongoose");
const searchHistoryRepository = require("../../repositories/search-history.repository");
const { generateEmbedding } = require("../../utils/embeddings");

const MAX_PRODUCTS = 200;

const CRITERIA_TYPES = Object.freeze([
  "cost", // totalCost (minimize)
  "benefit", // qualityIndex
  "benefit", // trust
  "benefit", // convenience
]);

class RankingService {
  constructor() {
    this.productRepository = productRepository;
    this.weightsService = new WeightsService();
    this.explanationService = new ExplanationService();
  }

  /**
   * Rank products for a given search query + filters using TOPSIS.
   *
   * @param {Object} payload
   * @param {string} payload.query
   * @param {Object} [payload.filters]
   * @param {number} [payload.limit]
   * @param {"default"|"custom"|"critic"} [payload.weightMethod]
   * @param {{ totalCost?: number, qualityIndex?: number, trust?: number, convenience?: number }} [payload.weights]
   * @returns {Promise<{ items: Array, meta: Object }>} ranked output
   */
  async rankSearch(payload, userId = null) {
    const {
      query,
      filters = {},
      sorting = { field: "relevance", order: "desc" },
      limit,
      page = 1,
      weightMethod = "default",
      weights,
      semantic,
    } = payload || {};

    if (!query || typeof query !== "string") {
      throw new ValidationError("Validation failed", { query: "Query is required" });
    }

    const pageNum = Math.max(1, parseInt(page) || 1);
    const limitNum = Math.max(1, parseInt(limit) || 20);
    const safeLimit = MAX_PRODUCTS; // Always retrieve up to MAX_PRODUCTS (200) for a proper TOPSIS candidate pool
    const normalizedFilters = this._normalizeFilters(filters);
    const sortBy = sorting?.field || "relevance";
    const order = sorting?.order || "desc";

    // Build database filters, excluding checkbox facets
    const dbFilters = { ...normalizedFilters };
    delete dbFilters.brand;
    delete dbFilters.brandId;
    delete dbFilters.platform;
    delete dbFilters.platformIds;
    delete dbFilters.category;

    let searchResults;
    const isSemantic = semantic === "true" || semantic === true;
    let queryVector = null;

    if (isSemantic) {
      logger.info(`Performing semantic vector search in ranking service for: "${query}"`);
      try {
        queryVector = await generateEmbedding(query.trim());
        if (queryVector && queryVector.length === 384) {
          searchResults = await this.productRepository.searchSemantic(queryVector, dbFilters, {
            page: 1,
            limit: safeLimit,
            sortBy,
            order,
          });
        } else {
          logger.warn("Failed to generate search vector in ranking service, falling back to keyword search.");
        }
      } catch (embedError) {
        logger.error("Error generating embedding during ranking query, falling back:", embedError.message);
      }
    }

    if (!searchResults) {
      // Search + filters + pre-ranking sort + limit(≤200)
      searchResults = await this.productRepository.search(query, dbFilters, {
        page: 1,
        limit: safeLimit,
        sortBy,
        order,
      });
    }

    const products = Array.isArray(searchResults?.products) ? searchResults.products : [];
    const enrichedProducts = products.map((product) => this._ensureComputedScores(product));

    // 1. Calculate facet counts from the unfiltered candidate pool (enrichedProducts)
    // Brands
    const brandMap = new Map();
    for (const p of enrichedProducts) {
      const brandName = p.brand;
      if (brandName) {
        const normBrand = brandName.trim();
        if (normBrand) {
          const key = normBrand.toLowerCase();
          if (!brandMap.has(key)) {
            brandMap.set(key, { name: normBrand, count: 0 });
          }
          brandMap.get(key).count++;
        }
      }
    }
    const brandCounts = Array.from(brandMap.values()).sort((a, b) => b.count - a.count);

    // Platforms
    const platformMap = new Map();
    for (const p of enrichedProducts) {
      const platformId = p.platform_id?._id ? String(p.platform_id._id) : (p.platform_id ? String(p.platform_id) : null);
      const platformName = p.platform_id?.name || p.platform_name || null;
      if (platformId && platformName) {
        if (!platformMap.has(platformId)) {
          platformMap.set(platformId, { id: platformId, name: platformName, count: 0 });
        }
        platformMap.get(platformId).count++;
      }
    }
    const platformCounts = Array.from(platformMap.values());

    // Categories
    const categoryMap = new Map();
    for (const p of enrichedProducts) {
      const categoryId = p.category_id?._id ? String(p.category_id._id) : (p.category_id ? String(p.category_id) : null);
      const categoryName = p.category_id?.name || p.category_name || null;
      if (categoryId && categoryName) {
        if (!categoryMap.has(categoryId)) {
          categoryMap.set(categoryId, { _id: categoryId, name: categoryName, count: 0 });
        }
        categoryMap.get(categoryId).count++;
      } else if (categoryName) {
        const key = categoryName.trim().toLowerCase();
        if (!categoryMap.has(key)) {
          categoryMap.set(key, { _id: categoryName, name: categoryName, count: 0 });
        }
        categoryMap.get(key).count++;
      }
    }
    const categoryCounts = Array.from(categoryMap.values()).sort((a, b) => b.count - a.count);

    // Price range
    let minPrice = Number.POSITIVE_INFINITY;
    let maxPrice = 0;
    for (const p of enrichedProducts) {
      const price = p.sale_price ?? p.price;
      if (typeof price === "number") {
        minPrice = Math.min(minPrice, price);
        maxPrice = Math.max(maxPrice, price);
      }
    }
    const priceRange = {
      min: Number.isFinite(minPrice) ? minPrice : 0,
      max: maxPrice > 0 ? maxPrice : 1000000,
    };

    // Conditions and Availability
    const conditionsSet = new Set();
    const availabilitySet = new Set();
    for (const p of enrichedProducts) {
      if (p.condition) {
        conditionsSet.add(p.condition);
      }
      if (p.availability) {
        availabilitySet.add(p.availability);
      }
    }

    // 2. Filter candidate pool in memory based on active checkbox filters
    const activeBrands = normalizedFilters.brand
      ? normalizedFilters.brand.split(',').filter(Boolean).map(b => b.trim().toLowerCase())
      : [];

    const activePlatforms = Array.isArray(normalizedFilters.platformIds)
      ? normalizedFilters.platformIds.map(p => String(p).toLowerCase())
      : (normalizedFilters.platform
          ? normalizedFilters.platform.split(',').filter(Boolean).map(p => String(p).toLowerCase())
          : []);

    const activeCategories = normalizedFilters.category
      ? normalizedFilters.category.split(',').filter(Boolean).map(c => c.trim().toLowerCase())
      : [];

    const filteredProducts = enrichedProducts.filter((p) => {
      // Brand Filter
      if (activeBrands.length > 0) {
        const productBrand = String(p.brand || "").trim().toLowerCase();
        if (!activeBrands.includes(productBrand)) {
          return false;
        }
      }

      // Platform Filter
      if (activePlatforms.length > 0) {
        const platformId = p.platform_id?._id ? String(p.platform_id._id).toLowerCase() : (p.platform_id ? String(p.platform_id).toLowerCase() : "");
        const platformName = String(p.platform_id?.name || p.platform_name || "").trim().toLowerCase();
        const matchesPlatform = activePlatforms.includes(platformId) || activePlatforms.includes(platformName);
        if (!matchesPlatform) {
          return false;
        }
      }

      // Category Filter
      if (activeCategories.length > 0) {
        const categoryId = p.category_id?._id ? String(p.category_id._id).toLowerCase() : (p.category_id ? String(p.category_id).toLowerCase() : "");
        const categoryName = String(p.category_id?.name || p.category_name || "").trim().toLowerCase();
        const matchesCategory = activeCategories.includes(categoryId) || activeCategories.includes(categoryName);
        if (!matchesCategory) {
          return false;
        }
      }

      return true;
    });

    // 3. Run TOPSIS ranking on the filtered subset of products
    let rankedWithRank = [];
    let resolvedWeights = {};
    let normalizedWeights = {};
    const totalItems = filteredProducts.length;

    if (filteredProducts.length > 0) {
      // Build decision matrix
      const matrix = this._buildDecisionMatrix(filteredProducts);

      // Weights
      resolvedWeights = this._resolveWeights(weightMethod, weights, matrix);
      normalizedWeights = this.weightsService.normalizeCustomWeights(resolvedWeights);
      const weightsArray = this.weightsService.toArray(normalizedWeights);

      // TOPSIS
      const { scores } = topsis(matrix, weightsArray, CRITERIA_TYPES);

      // Explain
      const averages = this.explanationService.calculateBatchAverages(filteredProducts);

      const ranked = filteredProducts.map((p, idx) => {
        const score = Number(scores[idx]) || 0;
        const computedScores = p.computed_scores;
        const explanationData = this.explanationService.buildExplanation(p, averages);
        const explanation = Array.isArray(explanationData?.tags) && explanationData.tags.length > 0
          ? explanationData.tags
          : ["Balanced option"];

        const valueScore = computedScores.totalCost > 0
          ? computedScores.qualityIndex / computedScores.totalCost
          : 0;

        const confidence = Math.min((Number(p.review_count) || 0) / 100, 1);

        return {
          id: String(p._id),
          name: p.name,
          score,
          image_url: this._extractImageUrl(p),
          product_url: p.original_url || null,
          computed_scores: {
            totalCost: computedScores.totalCost,
            qualityIndex: computedScores.qualityIndex,
            trust: computedScores.trust,
            convenience: computedScores.convenience,
          },
          valueScore,
          confidence,
          explanation,
          platform_id: p.platform_id?._id ? String(p.platform_id._id) : (p.platform_id ? String(p.platform_id) : null),
          platform_name: p.platform_id?.name || p.platform_name || null,
          price: p.price,
          sale_price: p.sale_price || null,
          average_rating: p.average_rating || 0,
          review_count: p.review_count || 0,
          availability: p.availability,
          condition: p.condition,
          brand: p.brand || null,
          category_id: p.category_id?._id ? String(p.category_id._id) : (p.category_id ? String(p.category_id) : null),
          category_name: p.category_id?.name || p.category_name || null,
        };
      });

      ranked.sort((a, b) => (b?.score || 0) - (a?.score || 0));

      rankedWithRank = ranked.map((product, index) => ({
        ...product,
        rank: index + 1,
      }));
    } else {
      // Fallback weights
      resolvedWeights = this._resolveWeights(weightMethod, weights, []);
      normalizedWeights = this.weightsService.normalizeCustomWeights(resolvedWeights);
    }

    // Apply pagination slicing
    const startIndex = (pageNum - 1) * limitNum;
    const paginatedProducts = rankedWithRank.slice(startIndex, startIndex + limitNum);

    // Save search history if user is authenticated
    if (userId) {
      try {
        const historyFilters = {
          brand: normalizedFilters.brand || null,
          min_price: normalizedFilters.minPrice ? parseFloat(normalizedFilters.minPrice) : null,
          max_price: normalizedFilters.maxPrice ? parseFloat(normalizedFilters.maxPrice) : null,
          results_count: totalItems,
        };

        if (normalizedFilters.category) {
          if (mongoose.Types.ObjectId.isValid(normalizedFilters.category)) {
            historyFilters.category_id = normalizedFilters.category;
          } else {
            historyFilters.category_name = normalizedFilters.category;
          }
        }

        await searchHistoryRepository.create({
          user_id: userId,
          query: query.trim(),
          filters: historyFilters,
          timestamp: new Date(),
        });
      } catch (historyError) {
        logger.error("Error saving search history in RankingService:", historyError);
      }
    }

    return {
      products: paginatedProducts,
      meta: {
        platforms: platformCounts,
        brands: brandCounts,
        categories: categoryCounts,
        priceRange,
        price_range: priceRange,
        conditions: Array.from(conditionsSet),
        availability: Array.from(availabilitySet),
        query,
        sorting: { field: sortBy, order },
        filters: normalizedFilters,
        limit: limitNum,
        total: totalItems,
        weightMethod,
        weights: normalizedWeights,
        criteria: this.weightsService.getCriteriaKeys(),
      },
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: totalItems,
        pages: Math.ceil(totalItems / limitNum),
      },
    };
  }

  /**
   * @private
   * @param {Array} products
   * @returns {number[][]}
   */
  _buildDecisionMatrix(products) {
    return (products || []).map((p) => {
      const s = p?.computed_scores || {};
      return [
        Number(s.totalCost) || 0,
        Number(s.qualityIndex) || 0,
        Number(s.trust) || 0,
        Number(s.convenience) || 0,
      ];
    });
  }

  /**
   * @private
   * @param {"default"|"custom"|"critic"} weightMethod
   * @param {Object} customWeights
   * @param {number[][]} matrix
   * @returns {{ totalCost: number, qualityIndex: number, trust: number, convenience: number }}
   */
  _resolveWeights(weightMethod, customWeights, matrix) {
    if (weightMethod === "default") {
      return this.weightsService.getDefaultWeights();
    }

    if (weightMethod === "custom") {
      return this.weightsService.normalizeCustomWeights(customWeights);
    }

    if (weightMethod === "critic") {
      return this.weightsService.calculateCriticWeights(matrix);
    }

    logger.warn("Invalid weightMethod provided; falling back to default", { weightMethod });

    throw new ValidationError(
      "Validation failed",
      { weightMethod: "Invalid weightMethod. Allowed: default, custom, critic" },
      ERROR_CODES.VALIDATION_ERROR
    );
  }

  /**
   * @private
   * @param {Object} filters
   * @returns {Object}
   */
  _normalizeFilters(filters = {}) {
    const normalized = { ...filters };

    if (normalized.priceMin !== undefined && normalized.minPrice === undefined) {
      normalized.minPrice = normalized.priceMin;
    }

    if (normalized.priceMax !== undefined && normalized.maxPrice === undefined) {
      normalized.maxPrice = normalized.priceMax;
    }

    return normalized;
  }

  /**
   * @private
   * @param {Object} product
   * @returns {Object}
   */
  _ensureComputedScores(product) {
    const existing = product?.computed_scores || {};
    const hasAllScores = Number.isFinite(Number(existing.totalCost))
      && Number.isFinite(Number(existing.qualityIndex))
      && Number.isFinite(Number(existing.trust))
      && Number.isFinite(Number(existing.convenience));

    if (hasAllScores) {
      return {
        ...product,
        computed_scores: {
          totalCost: Number(existing.totalCost),
          qualityIndex: Number(existing.qualityIndex),
          trust: Number(existing.trust),
          convenience: Number(existing.convenience),
        },
      };
    }

    const computed = {
      totalCost: this._computeTotalCost(product),
      qualityIndex: this._computeQualityIndex(product),
      trust: this._computeTrust(product),
      convenience: this._computeConvenience(product),
    };

    return {
      ...product,
      computed_scores: computed,
    };
  }

  /**
   * @private
   * @param {Object} product
   * @returns {number}
   */
  _computeTotalCost(product) {
    const basePrice = Number(product?.sale_price ?? product?.price) || 0;
    const shippingCost = Number(product?.shipping_cost) || 0;
    return basePrice + shippingCost;
  }

  /**
   * @private
   * @param {Object} product
   * @returns {number}
   */
  _computeQualityIndex(product) {
    const rating = Math.max(0, Math.min(5, Number(product?.average_rating) || 0));
    const reviewCount = Math.max(0, Number(product?.review_count) || 0);
    const positivePercentRaw = Number(product?.positive_percent);
    const positivePercent = positivePercentRaw === -1
      ? 50
      : Math.max(0, Math.min(100, Number.isFinite(positivePercentRaw) ? positivePercentRaw : 50));

    return ((rating / 5) * 0.5)
      + ((Math.log(reviewCount + 1) / 10) * 0.2)
      + ((positivePercent / 100) * 0.3);
  }

  /**
   * @private
   * @param {Object} product
   * @returns {number}
   */
  _computeTrust(product) {
    const reviewCount = Math.max(0, Number(product?.review_count) || 0);
    const reviewSignal = Math.min(reviewCount / 100, 1);
    const condition = String(product?.condition || "new").toLowerCase();
    const conditionSignal = condition === "new" ? 1 : 0.6;

    const positivePercentRaw = Number(product?.positive_percent);
    const positivePercent = positivePercentRaw === -1
      ? 50
      : Math.max(0, Math.min(100, Number.isFinite(positivePercentRaw) ? positivePercentRaw : 50));

    const platformTrustScoreRaw = Number(product?.platform_id?.trust_score);
    const platformTrustScore = Number.isFinite(platformTrustScoreRaw)
      ? Math.max(0, Math.min(1, platformTrustScoreRaw))
      : Number(process.env.DEFAULT_PLATFORM_TRUST_SCORE || 0.5);

    return (reviewSignal * 0.4)
      + (conditionSignal * 0.2)
      + ((positivePercent / 100) * 0.2)
      + (platformTrustScore * 0.2);
  }

  /**
   * @private
   * @param {Object} product
   * @returns {number}
   */
  _computeConvenience(product) {
    const deliveryDays = this._parseDeliveryDays(product?.delivery_time);
    const deliverySignal = 1 / deliveryDays;

    const availability = String(product?.availability || "").toLowerCase();
    const stockSignal = availability === "in stock" || availability === "in_stock" ? 1 : 0.5;

    return (deliverySignal * 0.6) + (stockSignal * 0.4);
  }

  /**
   * @private
   * @param {string} deliveryTime
   * @returns {number}
   */
  _parseDeliveryDays(deliveryTime) {
    if (!deliveryTime || typeof deliveryTime !== "string") {
      return 7;
    }

    const cleaned = deliveryTime.toLowerCase().trim();
    const rangeMatch = cleaned.match(/(\d+)\s*[-to]+\s*(\d+)/i);
    if (rangeMatch) {
      const minDays = Number(rangeMatch[1]) || 7;
      const maxDays = Number(rangeMatch[2]) || minDays;
      return Math.max(1, (minDays + maxDays) / 2);
    }

    const singleMatch = cleaned.match(/(\d+)/);
    if (singleMatch) {
      return Math.max(1, Number(singleMatch[1]) || 7);
    }

    if (cleaned.includes("same day")) return 1;
    if (cleaned.includes("next day")) return 2;
    return 7;
  }

  /**
   * @private
   * @param {Array<Object>} products
   * @returns {Array<{ id: string, name: string }>}
   */
  _extractPlatforms(products) {
    const seen = new Set();
    const platforms = [];

    for (const product of products || []) {
      const platformId = product?.platform_id?._id
        ? String(product.platform_id._id)
        : (product?.platform_id ? String(product.platform_id) : null);
      const platformName = product?.platform_id?.name || product?.platform_name || null;

      if (!platformId || !platformName || seen.has(platformId)) {
        continue;
      }

      seen.add(platformId);
      platforms.push({ id: platformId, name: platformName });
    }

    return platforms;
  }

  /**
   * @private
   * @param {Object} product
   * @returns {string|null}
   */
  _extractImageUrl(product) {
    if (typeof product?.image_url === "string" && product.image_url.trim()) {
      return product.image_url;
    }

    // Primary schema path: media.images[].url
    const images = Array.isArray(product?.media?.images) ? product.media.images : [];
    for (const img of images) {
      if (typeof img === "string" && img.trim()) {
        return img;
      }

      if (typeof img?.url === "string" && img.url.trim()) {
        return img.url;
      }
    }

    // Common fallback shapes from crawlers/importers
    const legacyImages = Array.isArray(product?.images) ? product.images : [];
    for (const img of legacyImages) {
      if (typeof img === "string" && img.trim()) {
        return img;
      }

      if (typeof img?.url === "string" && img.url.trim()) {
        return img.url;
      }
    }

    if (typeof product?.thumbnail === "string" && product.thumbnail.trim()) {
      return product.thumbnail;
    }

    return null;
  }
}

module.exports = RankingService;