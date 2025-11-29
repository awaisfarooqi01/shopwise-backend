/**
 * Brand Normalization Service
 * Smart brand matching with fuzzy logic and auto-learning
 */

const BrandRepository = require('../../repositories/brand.repository');
const { NotFoundError } = require('../../errors');
const { ERROR_CODES } = require('../../constants/error-codes');
const { logger } = require('../../utils/logger');

class BrandNormalizationService {
  constructor() {
    this.brandRepository = BrandRepository;
    // Confidence thresholds
    this.EXACT_MATCH_CONFIDENCE = 1.0;
    this.ALIAS_MATCH_CONFIDENCE = 0.95;
    this.FUZZY_MATCH_THRESHOLD = 0.8;
    this.AUTO_LEARN_THRESHOLD = 0.9;
  }

  /**
   * Normalize a brand name to canonical form
   * @param {string} brandName - Raw brand name from platform
   * @param {Object} options - Normalization options
   * @returns {Promise<Object>} Normalized brand result
   */
  async normalizeBrand(brandName, options = {}) {
    try {
      if (!brandName || typeof brandName !== 'string') {
        return {
          brand_id: null,
          confidence: 0,
          source: 'none',
          needs_review: true,
          original: brandName
        };
      }      const {
        autoLearn = true
      } = options;

      // Step 1: Clean the brand name
      const cleanedName = this._cleanBrandName(brandName);      // Step 2: Try exact match (case-insensitive)
      const exactMatch = await this.brandRepository.findByNameOrAlias(cleanedName);
      if (exactMatch) {
        return {
          brand_id: exactMatch._id,
          confidence: this.EXACT_MATCH_CONFIDENCE,
          source: 'exact_match',
          needs_review: false,
          original: brandName,
          normalized: exactMatch.name,
          canonical_name: exactMatch.name
        };
      }

      // Step 3: Try fuzzy matching ONLY if autoLearn is false (admin review mode)
      // When autoLearn=true (scraper mode), skip fuzzy matching to avoid wrong associations
      if (!autoLearn) {
        const fuzzyMatches = await this._fuzzyMatchBrand(cleanedName);
        if (fuzzyMatches.length > 0) {
          const bestMatch = fuzzyMatches[0];
          
          return {
            brand_id: bestMatch.brand_id,
            confidence: bestMatch.confidence,
            source: 'fuzzy_match',
            needs_review: true, // Always require manual review for fuzzy matches
            original: brandName,
            normalized: bestMatch.name,
            canonical_name: bestMatch.name,
            alternatives: fuzzyMatches.slice(1, 3) // Top 2 alternatives
          };
        }
      }

      // Step 4: No match found - scraper should create new brand
      // When autoLearn=true, this signals the scraper to create a new brand
      logger.info(`No brand match found for "${cleanedName}"${autoLearn ? ' - scraper should create new brand' : ''}`);
      
      return {
        brand_id: null,
        confidence: 0,
        source: 'no_match',
        needs_review: true,
        original: brandName,
        normalized: cleanedName, // Return cleaned name for consistency
        canonical_name: null,
        shouldCreate: autoLearn, // Signal to scraper that it should create new brand
        suggestion: await this._suggestNewBrand(cleanedName)
      };

    } catch (error) {
      logger.error('Error normalizing brand:', error);
      throw error;
    }
  }

  /**
   * Batch normalize multiple brand names
   * @param {Array<string>} brandNames - Array of brand names
   * @param {Object} options - Normalization options
   * @returns {Promise<Array>} Array of normalization results
   */
  async batchNormalize(brandNames, options = {}) {
    try {
      const results = await Promise.all(
        brandNames.map(name => this.normalizeBrand(name, options))
      );

      return {
        results,
        totalProcessed: results.length,
        matched: results.filter(r => r.brand_id).length,
        needsReview: results.filter(r => r.needs_review).length,
        avgConfidence: results.reduce((sum, r) => sum + r.confidence, 0) / results.length
      };
    } catch (error) {
      logger.error('Error in batch normalization:', error);
      throw error;
    }
  }

  /**
   * Clean and normalize brand name string
   * @param {string} brandName - Raw brand name
   * @returns {string} Cleaned brand name
   * @private
   */
  _cleanBrandName(brandName) {
    return brandName
      .trim()
      .replace(/\s+/g, ' ') // Multiple spaces to single
      .replace(/[™®©]/g, '') // Remove trademark symbols
      .replace(/\s+(Pakistan|International|Inc|Ltd|Corp|Co)\.?$/i, '') // Remove company suffixes
      .trim();
  }

  /**
   * Normalize brand name for comparison
   * @param {string} brandName - Brand name
   * @returns {string} Normalized name
   * @private
   */
  _normalizeName(brandName) {
    return brandName
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '') // Remove all non-alphanumeric
      .trim();
  }

  /**
   * Perform fuzzy matching against existing brands
   * @param {string} brandName - Brand name to match
   * @returns {Promise<Array>} Matching brands with confidence scores
   * @private
   */
  async _fuzzyMatchBrand(brandName) {
    try {
      // Get all verified brands
      const brands = await this.brandRepository.findAll({ 
        includeUnverified: false 
      });

      const normalizedInput = this._normalizeName(brandName);
      const matches = [];

      for (const brand of brands) {
        // Check against brand name
        const nameScore = this._calculateSimilarity(
          normalizedInput,
          this._normalizeName(brand.name)
        );

        if (nameScore >= this.FUZZY_MATCH_THRESHOLD) {
          matches.push({
            brand_id: brand._id,
            name: brand.name,
            confidence: nameScore,
            matchType: 'name'
          });
          continue;
        }

        // Check against aliases
        if (brand.aliases && brand.aliases.length > 0) {
          for (const alias of brand.aliases) {
            const aliasScore = this._calculateSimilarity(
              normalizedInput,
              this._normalizeName(alias)
            );

            if (aliasScore >= this.FUZZY_MATCH_THRESHOLD) {
              matches.push({
                brand_id: brand._id,
                name: brand.name,
                confidence: aliasScore * 0.95, // Slightly lower for alias match
                matchType: 'alias',
                matchedAlias: alias
              });
              break; // Only count best alias match
            }
          }
        }
      }

      // Sort by confidence (highest first)
      return matches.sort((a, b) => b.confidence - a.confidence);

    } catch (error) {
      logger.error('Error in fuzzy matching:', error);
      return [];
    }
  }

  /**
   * Calculate string similarity using Levenshtein distance
   * @param {string} str1 - First string
   * @param {string} str2 - Second string
   * @returns {number} Similarity score (0-1)
   * @private
   */
  _calculateSimilarity(str1, str2) {
    // Handle exact match
    if (str1 === str2) return 1.0;

    // Handle empty strings
    if (str1.length === 0 || str2.length === 0) return 0;

    // Handle substring matches
    if (str1.includes(str2) || str2.includes(str1)) {
      return 0.85;
    }

    // Calculate Levenshtein distance
    const distance = this._levenshteinDistance(str1, str2);
    const maxLength = Math.max(str1.length, str2.length);
    
    // Convert distance to similarity (0-1 scale)
    return 1 - (distance / maxLength);
  }

  /**
   * Calculate Levenshtein distance between two strings
   * @param {string} str1 - First string
   * @param {string} str2 - Second string
   * @returns {number} Edit distance
   * @private
   */
  _levenshteinDistance(str1, str2) {
    const matrix = [];

    // Initialize first column
    for (let i = 0; i <= str2.length; i++) {
      matrix[i] = [i];
    }

    // Initialize first row
    for (let j = 0; j <= str1.length; j++) {
      matrix[0][j] = j;
    }

    // Fill in the rest of the matrix
    for (let i = 1; i <= str2.length; i++) {
      for (let j = 1; j <= str1.length; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1, // substitution
            matrix[i][j - 1] + 1,     // insertion
            matrix[i - 1][j] + 1      // deletion
          );
        }
      }
    }

    return matrix[str2.length][str1.length];
  }

  /**
   * Suggest creating a new brand
   * @param {string} brandName - Cleaned brand name
   * @returns {Object} Suggestion details
   * @private
   */
  async _suggestNewBrand(brandName) {
    return {
      action: 'create_new',
      suggestedName: brandName,
      normalized_name: this._normalizeName(brandName),
      requiresManualReview: true
    };
  }

  /**
   * Learn from manual corrections
   * @param {string} originalName - Original brand name from platform
   * @param {string} correctBrandId - Correct brand ID
   * @returns {Promise<Object>} Learning result
   */
  async learnFromCorrection(originalName, correctBrandId) {
    try {
      const brand = await this.brandRepository.findById(correctBrandId);
      if (!brand) {
        throw new NotFoundError(
          'Brand not found',
          ERROR_CODES.BRAND_NOT_FOUND
        );
      }

      const cleanedName = this._cleanBrandName(originalName);
      
      // Add as alias if not already present
      await this.brandRepository.addAlias(correctBrandId, cleanedName);

      logger.info(`Learned correction: "${originalName}" → "${brand.name}"`);

      return {
        success: true,
        brandId: correctBrandId,
        brandName: brand.name,
        learnedAlias: cleanedName
      };

    } catch (error) {
      logger.error('Error learning from correction:', error);
      throw error;
    }
  }

  /**
   * Get brands needing manual review
   * @param {number} limit - Maximum results
   * @returns {Promise<Array>} Brands needing review
   */
  async getBrandsNeedingReview(limit = 50) {
    try {
      // This would typically query products with needs_review flag
      // For now, return unverified brands
      const brands = await this.brandRepository.findAll({
        includeUnverified: true,
        sortBy: 'product_count',
        limit
      });

      return brands.filter(b => !b.is_verified);

    } catch (error) {
      logger.error('Error getting brands needing review:', error);
      throw error;
    }
  }

  /**
   * Suggest brand merges (find potential duplicates)
   * @param {number} limit - Maximum suggestions
   * @returns {Promise<Array>} Merge suggestions
   */
  async suggestMerges(limit = 20) {
    try {
      const brands = await this.brandRepository.findAll({
        includeUnverified: false,
        sortBy: 'product_count'
      });

      const suggestions = [];

      for (let i = 0; i < brands.length && suggestions.length < limit; i++) {
        for (let j = i + 1; j < brands.length && suggestions.length < limit; j++) {
          const similarity = this._calculateSimilarity(
            this._normalizeName(brands[i].name),
            this._normalizeName(brands[j].name)
          );

          if (similarity >= 0.85) {
            suggestions.push({
              brand1: {
                id: brands[i]._id,
                name: brands[i].name,
                product_count: brands[i].product_count
              },
              brand2: {
                id: brands[j]._id,
                name: brands[j].name,
                product_count: brands[j].product_count
              },
              similarity,
              suggestedAction: brands[i].product_count >= brands[j].product_count
                ? `Merge "${brands[j].name}" into "${brands[i].name}"`
                : `Merge "${brands[i].name}" into "${brands[j].name}"`
            });
          }
        }
      }

      return suggestions.sort((a, b) => b.similarity - a.similarity);

    } catch (error) {
      logger.error('Error suggesting merges:', error);
      throw error;
    }
  }

  /**
   * Get normalization statistics
   * @returns {Promise<Object>} Statistics
   */
  async getStatistics() {
    try {
      const brandStats = await this.brandRepository.getStatistics();

      return {
        totalBrands: brandStats.total,
        verifiedBrands: brandStats.verified,
        unverifiedBrands: brandStats.total - brandStats.verified,
        totalProducts: brandStats.totalProducts,
        avgProductsPerBrand: Math.round(brandStats.avgProductsPerBrand),
        avgPopularity: brandStats.avgPopularity.toFixed(2)
      };

    } catch (error) {
      logger.error('Error getting normalization statistics:', error);
      throw error;
    }
  }
}

module.exports = new BrandNormalizationService();
