/**
 * Category Mapping Service
 * Smart category mapping with multiple strategies
 */

const categoryMappingRepository = require('../../repositories/category-mapping.repository');
const CategoryRepository = require('../../repositories/category.repository');
const { ValidationError, NotFoundError } = require('../../errors');
const { ERROR_CODES } = require('../../constants/error-codes');
const { logger } = require('../../utils/logger');
const mongoose = require('mongoose');

class CategoryMappingService {
  constructor() {
    // categoryMappingRepository is already an instance (singleton)
    this.mappingRepository = categoryMappingRepository;
    // CategoryRepository is a class, so we need to instantiate it
    this.categoryRepository = new CategoryRepository();
    
    // Confidence thresholds
    this.EXACT_MATCH_CONFIDENCE = 1.0;
    this.KEYWORD_MATCH_CONFIDENCE = 0.85;
    this.FUZZY_MATCH_THRESHOLD = 0.7;
    this.AUTO_CREATE_THRESHOLD = 0.9;
  }

  /**
   * Get all category mappings
   * @param {Object} options - Query options
   * @returns {Promise<Array>} Category mappings
   */
  async getAllMappings(options = {}) {
    try {
      return await this.mappingRepository.findAll(options);
    } catch (error) {
      logger.error('Error getting all mappings:', error);
      throw error;
    }
  }

  /**
   * Get mapping by ID
   * @param {string} mappingId - Mapping ID
   * @returns {Promise<Object>} Mapping object
   */
  async getMappingById(mappingId) {
    try {
      if (!mongoose.Types.ObjectId.isValid(mappingId)) {
        throw new ValidationError(
          'Invalid mapping ID',
          ERROR_CODES.INVALID_OBJECT_ID
        );
      }

      const mapping = await this.mappingRepository.findById(mappingId);
      if (!mapping) {
        throw new NotFoundError(
          'Mapping not found',
          ERROR_CODES.NOT_FOUND
        );
      }

      return mapping;
    } catch (error) {
      logger.error('Error getting mapping by ID:', error);
      throw error;
    }
  }

  /**
   * Map platform category to our category
   * @param {string} platformId - Platform ID
   * @param {string} platformCategory - Platform category name
   * @param {Object} options - Mapping options
   * @returns {Promise<Object>} Mapping result
   */
  async mapCategory(platformId, platformCategory, options = {}) {
    try {
      if (!platformId || !platformCategory) {
        throw new ValidationError(
          'Platform ID and category are required',
          ERROR_CODES.VALIDATION_ERROR
        );
      }

      if (!mongoose.Types.ObjectId.isValid(platformId)) {
        throw new ValidationError(
          'Invalid platform ID',
          ERROR_CODES.INVALID_OBJECT_ID
        );
      }

      const {
        platformCategoryPath = null,
        autoCreate = true,
        minConfidence = this.FUZZY_MATCH_THRESHOLD
      } = options;

      // Step 1: Check for existing mapping
      const existingMapping = await this.mappingRepository.findMapping(
        platformId,
        platformCategory
      );      if (existingMapping) {
        // Increment usage count
        await this.mappingRepository.incrementUsage(existingMapping._id.toString());

        return {
          category_id: existingMapping.our_category_id._id || existingMapping.our_category_id,
          category_name: existingMapping.our_category_id.name || null,
          subcategory_id: existingMapping.our_subcategory_id?._id || existingMapping.our_subcategory_id,
          subcategory_name: existingMapping.our_subcategory_id?.name || null,
          confidence: existingMapping.confidence,
          source: 'existing_mapping',
          needs_review: !existingMapping.is_verified,
          original_category: platformCategory,
          mapping_id: existingMapping._id
        };      }

      // Step 2: Try to find matching category (only if autoCreate is enabled)
      if (autoCreate) {
        const match = await this._findMatchingCategory(platformCategory);

        if (match && match.confidence >= minConfidence) {
          // Auto-create mapping if confidence is high enough
          if (match.confidence >= this.AUTO_CREATE_THRESHOLD) {
            const newMapping = await this.mappingRepository.create({
              platform_id: platformId,
              platform_category: platformCategory,
              platform_category_path: platformCategoryPath,
              our_category_id: match.category_id,
              our_subcategory_id: match.subcategory_id,
              mapping_type: 'automatic',
              confidence: match.confidence,
              is_verified: false,
              usage_count: 1
            });

            logger.info(`Auto-created mapping: "${platformCategory}" → "${match.category_name}"`);

            return {
              category_id: match.category_id,
              subcategory_id: match.subcategory_id,
              confidence: match.confidence,
              source: 'auto_created',
              needs_review: false,
              original_category: platformCategory,
              mapping_id: newMapping._id
            };
          }

          // Suggest the match but don't use it
          return {
            category_id: null,
            subcategory_id: null,
            confidence: match.confidence,
            source: 'inferred',
            needs_review: true,
            original_category: platformCategory,
            suggested: true,
            suggestion: {
              category_id: match.category_id,
              category_name: match.category_name,
              subcategory_id: match.subcategory_id,
              subcategory_name: match.subcategory_name,
              confidence: match.confidence
            }
          };
        }
      }

      // Step 3: No match found or autoCreate disabled
      return {
        category_id: null,
        subcategory_id: null,
        confidence: 0,
        source: 'no_match',
        needs_review: true,
        original_category: platformCategory,
        suggestions: await this._suggestCategories(platformCategory)
      };

    } catch (error) {
      logger.error('Error mapping category:', error);
      throw error;
    }
  }

  /**
   * Batch map multiple platform categories
   * @param {string} platformId - Platform ID
   * @param {Array} categories - Array of {category, categoryPath}
   * @param {Object} options - Mapping options
   * @returns {Promise<Object>} Batch mapping results
   */
  async batchMap(platformId, categories, options = {}) {
    try {
      const results = await Promise.all(
        categories.map(({ category, categoryPath }) =>
          this.mapCategory(platformId, category, {
            ...options,
            platformCategoryPath: categoryPath
          })
        )
      );

      return {
        results,
        totalProcessed: results.length,
        mapped: results.filter(r => r.category_id).length,
        needsReview: results.filter(r => r.needs_review).length,
        avgConfidence: results.reduce((sum, r) => sum + r.confidence, 0) / results.length
      };

    } catch (error) {
      logger.error('Error in batch mapping:', error);
      throw error;
    }
  }

  /**
   * Create a manual mapping
   * @param {Object} mappingData - Mapping data
   * @returns {Promise<Object>} Created mapping
   */
  async createManualMapping(mappingData) {
    try {
      const {
        platform_id,
        platform_category,
        platform_category_path,
        our_category_id,
        our_subcategory_id
      } = mappingData;

      // Validate required fields
      if (!platform_id || !platform_category || !our_category_id) {
        throw new ValidationError(
          'Platform ID, platform category, and our category ID are required',
          ERROR_CODES.VALIDATION_ERROR
        );
      }

      // Validate ObjectIds
      if (!mongoose.Types.ObjectId.isValid(platform_id) ||
          !mongoose.Types.ObjectId.isValid(our_category_id)) {
        throw new ValidationError(
          'Invalid ID format',
          ERROR_CODES.INVALID_OBJECT_ID
        );
      }

      if (our_subcategory_id && !mongoose.Types.ObjectId.isValid(our_subcategory_id)) {
        throw new ValidationError(
          'Invalid subcategory ID format',
          ERROR_CODES.INVALID_OBJECT_ID
        );
      }

      // Check if mapping already exists
      const existing = await this.mappingRepository.findMapping(
        platform_id,
        platform_category
      );

      if (existing) {
        // Update existing mapping
        return await this.mappingRepository.update(existing._id.toString(), {
          our_category_id,
          our_subcategory_id,
          platform_category_path,
          mapping_type: 'manual',
          confidence: 1.0,
          is_verified: true
        });
      }

      // Create new mapping
      return await this.mappingRepository.create({
        platform_id,
        platform_category,
        platform_category_path,
        our_category_id,
        our_subcategory_id,
        mapping_type: 'manual',
        confidence: 1.0,
        is_verified: true,
        usage_count: 0
      });

    } catch (error) {
      logger.error('Error creating manual mapping:', error);
      throw error;
    }
  }

  /**
   * Update an existing mapping
   * @param {string} mappingId - Mapping ID
   * @param {Object} updateData - Update data
   * @returns {Promise<Object>} Updated mapping
   */
  async updateMapping(mappingId, updateData) {
    try {
      if (!mongoose.Types.ObjectId.isValid(mappingId)) {
        throw new ValidationError(
          'Invalid mapping ID',
          ERROR_CODES.INVALID_OBJECT_ID
        );
      }

      const mapping = await this.mappingRepository.findById(mappingId);
      if (!mapping) {
        throw new NotFoundError(
          'Mapping not found',
          ERROR_CODES.NOT_FOUND
        );
      }

      return await this.mappingRepository.update(mappingId, updateData);

    } catch (error) {
      logger.error('Error updating mapping:', error);
      throw error;
    }
  }

  /**
   * Verify a mapping
   * @param {string} mappingId - Mapping ID
   * @returns {Promise<Object>} Verified mapping
   */
  async verifyMapping(mappingId) {
    try {
      if (!mongoose.Types.ObjectId.isValid(mappingId)) {
        throw new ValidationError(
          'Invalid mapping ID',
          ERROR_CODES.INVALID_OBJECT_ID
        );
      }

      return await this.mappingRepository.verify(mappingId);

    } catch (error) {
      logger.error('Error verifying mapping:', error);
      throw error;
    }
  }

  /**
   * Delete a mapping
   * @param {string} mappingId - Mapping ID
   * @returns {Promise<boolean>} Success status
   */
  async deleteMapping(mappingId) {
    try {
      if (!mongoose.Types.ObjectId.isValid(mappingId)) {
        throw new ValidationError(
          'Invalid mapping ID',
          ERROR_CODES.INVALID_OBJECT_ID
        );
      }

      return await this.mappingRepository.delete(mappingId);

    } catch (error) {
      logger.error('Error deleting mapping:', error);
      throw error;
    }
  }

  /**
   * Get all mappings for a platform
   * @param {string} platformId - Platform ID
   * @returns {Promise<Array>} Platform mappings
   */
  async getPlatformMappings(platformId) {
    try {
      if (!mongoose.Types.ObjectId.isValid(platformId)) {
        throw new ValidationError(
          'Invalid platform ID',
          ERROR_CODES.INVALID_OBJECT_ID
        );
      }

      return await this.mappingRepository.getByPlatform(platformId);

    } catch (error) {
      logger.error('Error getting platform mappings:', error);
      throw error;
    }
  }

  /**
   * Get unmapped categories for a platform
   * @param {string} platformId - Platform ID
   * @param {number} minUsageCount - Minimum usage count
   * @returns {Promise<Array>} Unmapped categories
   */
  async getUnmappedCategories(platformId, minUsageCount = 1) {
    try {
      if (!mongoose.Types.ObjectId.isValid(platformId)) {
        throw new ValidationError(
          'Invalid platform ID',
          ERROR_CODES.INVALID_OBJECT_ID
        );
      }

      return await this.mappingRepository.getUnmappedForPlatform(
        platformId,
        minUsageCount
      );

    } catch (error) {
      logger.error('Error getting unmapped categories:', error);
      throw error;
    }
  }

  /**
   * Get mappings needing review
   * @param {number} maxConfidence - Maximum confidence threshold
   * @returns {Promise<Array>} Mappings needing review
   */
  async getMappingsNeedingReview(maxConfidence = 0.7) {
    try {
      return await this.mappingRepository.getNeedingReview(maxConfidence);

    } catch (error) {
      logger.error('Error getting mappings needing review:', error);
      throw error;
    }
  }

  /**
   * Learn from manual correction
   * @param {string} platformId - Platform ID
   * @param {string} platformCategory - Platform category
   * @param {string} correctCategoryId - Correct category ID
   * @param {string} correctSubcategoryId - Correct subcategory ID (optional)
   * @returns {Promise<Object>} Learning result
   */
  async learnFromCorrection(platformId, platformCategory, correctCategoryId, correctSubcategoryId = null) {
    try {
      return await this.createManualMapping({
        platform_id: platformId,
        platform_category: platformCategory,
        our_category_id: correctCategoryId,
        our_subcategory_id: correctSubcategoryId
      });

    } catch (error) {
      logger.error('Error learning from correction:', error);
      throw error;
    }
  }  /**
   * Find matching category for platform category
   * @param {string} platformCategory - Platform category name
   * @returns {Promise<Object>} Best matching category
   * @private
   */
  async _findMatchingCategory(platformCategory) {
    try {
      // Get all our categories
      const categories = await this.categoryRepository.findAll(false);

      const cleanedInput = this._cleanCategoryName(platformCategory);
      const matches = [];

      for (const category of categories) {
        const cleanedCategory = this._cleanCategoryName(category.name);

        // Exact match
        if (cleanedInput === cleanedCategory) {
          return {
            category_id: category._id,
            subcategory_id: null,
            category_name: category.name,
            confidence: this.EXACT_MATCH_CONFIDENCE,
            matchType: 'exact'
          };
        }

        // Keyword match
        if (this._containsKeywords(cleanedInput, cleanedCategory)) {
          matches.push({
            category_id: category._id,
            subcategory_id: null,
            category_name: category.name,
            confidence: this.KEYWORD_MATCH_CONFIDENCE,
            matchType: 'keyword'
          });
          continue;
        }

        // Fuzzy match
        const similarity = this._calculateSimilarity(cleanedInput, cleanedCategory);
        if (similarity >= this.FUZZY_MATCH_THRESHOLD) {
          matches.push({
            category_id: category._id,
            subcategory_id: null,
            category_name: category.name,
            confidence: similarity,
            matchType: 'fuzzy'
          });
        }
      }

      // Return best match
      if (matches.length > 0) {
        return matches.sort((a, b) => b.confidence - a.confidence)[0];
      }

      return null;

    } catch (error) {
      logger.error('Error finding matching category:', error);
      return null;
    }
  }

  /**
   * Clean category name for comparison
   * @param {string} categoryName - Category name
   * @returns {string} Cleaned name
   * @private
   */
  _cleanCategoryName(categoryName) {
    return categoryName
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Check if category contains keywords from input
   * @param {string} input - Input category
   * @param {string} category - Our category
   * @returns {boolean} Contains keywords
   * @private
   */
  _containsKeywords(input, category) {
    const inputWords = input.split(' ').filter(w => w.length > 2);
    const categoryWords = category.split(' ');

    // Check if most input words are in category
    const matchedWords = inputWords.filter(word =>
      categoryWords.some(cw => cw.includes(word) || word.includes(cw))
    );

    return matchedWords.length >= Math.ceil(inputWords.length * 0.7);
  }

  /**
   * Calculate string similarity
   * @param {string} str1 - First string
   * @param {string} str2 - Second string
   * @returns {number} Similarity score (0-1)
   * @private
   */
  _calculateSimilarity(str1, str2) {
    if (str1 === str2) return 1.0;
    if (str1.length === 0 || str2.length === 0) return 0;
    if (str1.includes(str2) || str2.includes(str1)) return 0.85;

    const distance = this._levenshteinDistance(str1, str2);
    const maxLength = Math.max(str1.length, str2.length);
    return 1 - (distance / maxLength);
  }

  /**
   * Calculate Levenshtein distance
   * @param {string} str1 - First string
   * @param {string} str2 - Second string
   * @returns {number} Edit distance
   * @private
   */
  _levenshteinDistance(str1, str2) {
    const matrix = [];

    for (let i = 0; i <= str2.length; i++) {
      matrix[i] = [i];
    }

    for (let j = 0; j <= str1.length; j++) {
      matrix[0][j] = j;
    }

    for (let i = 1; i <= str2.length; i++) {
      for (let j = 1; j <= str1.length; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          );
        }
      }
    }

    return matrix[str2.length][str1.length];
  }

  /**
   * Suggest categories for unmapped platform category
   * @param {string} platformCategory - Platform category
   * @returns {Promise<Array>} Category suggestions
   * @private
   */
  async _suggestCategories(platformCategory) {
    try {
      const categories = await this.categoryRepository.findAll(false);
      const cleanedInput = this._cleanCategoryName(platformCategory);
      const suggestions = [];

      for (const category of categories) {
        const similarity = this._calculateSimilarity(
          cleanedInput,
          this._cleanCategoryName(category.name)
        );

        if (similarity >= 0.5) {
          suggestions.push({
            category_id: category._id,
            category_name: category.name,
            similarity
          });
        }
      }

      return suggestions
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, 5);

    } catch (error) {
      logger.error('Error suggesting categories:', error);
      return [];
    }
  }

  /**
   * Get mapping statistics
   * @returns {Promise<Object>} Statistics
   */
  async getStatistics() {
    try {
      return await this.mappingRepository.getStatistics();

    } catch (error) {
      logger.error('Error getting mapping statistics:', error);
      throw error;
    }
  }
}

module.exports = new CategoryMappingService();
