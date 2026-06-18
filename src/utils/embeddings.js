/**
 * Embeddings Utility
 * Generates vector embeddings for products and search queries using Xenova/all-MiniLM-L6-v2
 */

const { pipeline } = require('@xenova/transformers');
const { logger } = require('./logger');

let extractor = null;

/**
 * Initializes the transformers pipeline and caches the model.
 * @returns {Promise<Function>} Extractor pipeline function
 */
async function getExtractor() {
  if (!extractor) {
    try {
      logger.info('Initializing Xenova all-MiniLM-L6-v2 feature extractor...');
      // By default, this downloads the model file from HuggingFace to a local cache directory
      extractor = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
      logger.info('Xenova extractor pipeline successfully initialized.');
    } catch (error) {
      logger.error('Failed to initialize Xenova transformers pipeline:', error);
      throw error;
    }
  }
  return extractor;
}

/**
 * Generates a 384-dimensional vector embedding for a given text.
 * @param {string} text - Input text
 * @returns {Promise<Array<number>>} 384 float numbers array
 */
async function generateEmbedding(text) {
  if (!text || typeof text !== 'string' || text.trim() === '') {
    return [];
  }

  try {
    const pipe = await getExtractor();
    // Compute feature extraction (pooling mean and normalize values)
    const result = await pipe(text.trim(), { pooling: 'mean', normalize: true });
    // Convert Float32Array to standard JS number Array
    return Array.from(result.data);
  } catch (error) {
    logger.error('Error generating vector embedding for text:', error);
    throw error;
  }
}

/**
 * Combines standard product fields into a normalized text representation for semantic encoding.
 * @param {Object} product - Product database object
 * @returns {string} Combined product details string
 */
function buildProductSearchText(product) {
  if (!product) return '';
  const title = product.name || '';
  const brand = product.brand || 'Generic';
  const category = product.category_name || product.category || '';
  const subcategory = product.subcategory_name || '';

  return `${title} Brand: ${brand} Category: ${category} ${subcategory}`.trim().replace(/\s+/g, ' ');
}

module.exports = {
  generateEmbedding,
  buildProductSearchText,
};
