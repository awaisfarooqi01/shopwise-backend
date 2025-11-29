/**
 * Brand Services Index
 * Exports all brand-related services
 */

const BrandService = require('./brand.service');
const BrandNormalizationService = require('./brand-normalization.service');
const CategoryMappingService = require('./category-mapping.service');

module.exports = {
  BrandService,
  BrandNormalizationService,
  CategoryMappingService
};
