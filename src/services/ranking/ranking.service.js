/**
 * RankingService
 *
 * Implements the MCDM ranking engine pipeline described in `docs/MCDM-ranking-engine.md`:
 * Search → Limit (≤200) → Criteria (precomputed) → Weights (Default/User/CRITIC)
 * → Normalize → TOPSIS → Score → Explain → Respond
 */

const mongoose = require("mongoose");

const productRepository = require("../../repositories/product.repository");
const WeightsService = require("../weights.service");
const ExplanationService = require("../explanation.service");
const { topsis } = require("../../utils/topsis");
const { ValidationError } = require("../../errors");
const { ERROR_CODES } = require("../../constants/error-codes");
const { logger } = require("../../utils/logger");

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
  async rankSearch(payload) {
    const {
      query,
      filters = {},
      limit,
      weightMethod = "default",
      weights,
    } = payload || {};

    if (!query || typeof query !== "string") {
      throw new ValidationError("Validation failed", { query: "Query is required" });
    }

    const safeLimit = Math.min(Number(limit) || 150, MAX_PRODUCTS);

    // Search → Limit (≤200)
    const searchResults = await this.productRepository.search(query, filters, {
      page: 1,
      limit: safeLimit,
      sortBy: "relevance",
      order: "desc",
    });

    const products = Array.isArray(searchResults?.products) ? searchResults.products : [];

    // Build decision matrix from precomputed criteria (fast path)
    const matrix = this._buildDecisionMatrix(products);

    // Weights
    const resolvedWeights = this._resolveWeights(weightMethod, weights, matrix);
    const weightsArray = this.weightsService.toArray(resolvedWeights);

    // TOPSIS
    const { scores } = topsis(matrix, weightsArray, CRITERIA_TYPES);

    // Explain
    const averages = this.explanationService.calculateBatchAverages(products);

    const ranked = products.map((p, idx) => {
      const explanation = this.explanationService.buildExplanation(p, averages);

      return {
        ...p,
        mcdm: {
          score: scores[idx] || 0,
          weights: resolvedWeights,
          explanation,
        },
      };
    });

    ranked.sort((a, b) => (b?.mcdm?.score || 0) - (a?.mcdm?.score || 0));

    return {
      items: ranked,
      meta: {
        query,
        limit: safeLimit,
        returned: ranked.length,
        weightMethod,
        weights: resolvedWeights,
        criteria: this.weightsService.getCriteriaKeys(),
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
}

module.exports = RankingService;