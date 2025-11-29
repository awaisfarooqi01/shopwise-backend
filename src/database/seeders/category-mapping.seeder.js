/**
 * Category Mapping Seeder
 * Seeds initial category mappings for different platforms
 */

const CategoryMapping = require('../../models/category-mapping.model');
const { Platform, Category } = require('../../models');
const { logger } = require('../../utils/logger');

async function seedCategoryMappings() {
  try {
    logger.info('🌱 Seeding category mappings...');

    // Get platforms
    const priceoye = await Platform.findOne({ name: 'PriceOye' });
    const daraz = await Platform.findOne({ name: 'Daraz' });
    const telemart = await Platform.findOne({ name: 'Telemart' });

    if (!priceoye || !daraz || !telemart) {
      logger.warn('⚠️ Platforms not found. Please seed platforms first.');
      return [];
    }

    // Get categories
    const electronics = await Category.findOne({ name: 'Electronics', level: 0 });
    const fashion = await Category.findOne({ name: 'Fashion', level: 0 });
    
    const mobilePhones = await Category.findOne({ name: 'Mobile Phones', parent_category_id: electronics?._id });
    const laptops = await Category.findOne({ name: 'Laptops', parent_category_id: electronics?._id });
    const smartWatches = await Category.findOne({ name: 'Smart Watches', parent_category_id: electronics?._id });
    const powerBanks = await Category.findOne({ name: 'Power Banks', parent_category_id: electronics?._id });
    const tablets = await Category.findOne({ name: 'Tablets', parent_category_id: electronics?._id });    const mensClothing = await Category.findOne({ name: "Men's Clothing", parent_category_id: fashion?._id });

    // PriceOye Category Mappings
    const priceoyeMappings = [
      {
        platform_id: priceoye._id,
        platform_category: 'Mobiles',
        platform_category_path: 'Mobiles',
        our_category_id: electronics?._id,
        our_subcategory_id: mobilePhones?._id,
        mapping_type: 'manual',
        confidence: 1.0,
        is_verified: true,
      },
      {
        platform_id: priceoye._id,
        platform_category: 'Mobile Phones',
        platform_category_path: 'Mobile Phones',
        our_category_id: electronics?._id,
        our_subcategory_id: mobilePhones?._id,
        mapping_type: 'manual',
        confidence: 1.0,
        is_verified: true,
      },
      {
        platform_id: priceoye._id,
        platform_category: 'Laptops',
        platform_category_path: 'Laptops',
        our_category_id: electronics?._id,
        our_subcategory_id: laptops?._id,
        mapping_type: 'manual',
        confidence: 1.0,
        is_verified: true,
      },
      {
        platform_id: priceoye._id,
        platform_category: 'Smart Watches',
        platform_category_path: 'Smart Watches',
        our_category_id: electronics?._id,
        our_subcategory_id: smartWatches?._id,
        mapping_type: 'manual',
        confidence: 1.0,
        is_verified: true,
      },
      {
        platform_id: priceoye._id,
        platform_category: 'Power Banks',
        platform_category_path: 'Power Banks',
        our_category_id: electronics?._id,
        our_subcategory_id: powerBanks?._id,
        mapping_type: 'manual',
        confidence: 1.0,
        is_verified: true,
      },
      {
        platform_id: priceoye._id,
        platform_category: 'Tablets',
        platform_category_path: 'Tablets',
        our_category_id: electronics?._id,
        our_subcategory_id: tablets?._id,
        mapping_type: 'manual',
        confidence: 1.0,
        is_verified: true,
      },
    ];

    // Daraz Category Mappings
    const darazMappings = [
      {
        platform_id: daraz._id,
        platform_category: 'Mobile & Accessories',
        platform_category_path: 'Electronic Devices > Mobile & Accessories',
        our_category_id: electronics?._id,
        our_subcategory_id: mobilePhones?._id,
        mapping_type: 'manual',
        confidence: 1.0,
        is_verified: true,
      },
      {
        platform_id: daraz._id,
        platform_category: 'Smartphones',
        platform_category_path: 'Electronic Devices > Mobile & Accessories > Smartphones',
        our_category_id: electronics?._id,
        our_subcategory_id: mobilePhones?._id,
        mapping_type: 'manual',
        confidence: 1.0,
        is_verified: true,
      },
      {
        platform_id: daraz._id,
        platform_category: 'Laptops',
        platform_category_path: 'Electronic Devices > Laptops',
        our_category_id: electronics?._id,
        our_subcategory_id: laptops?._id,
        mapping_type: 'manual',
        confidence: 1.0,
        is_verified: true,
      },
      {
        platform_id: daraz._id,
        platform_category: "Men's Fashion",
        platform_category_path: "Fashion > Men's Fashion",
        our_category_id: fashion?._id,
        our_subcategory_id: mensClothing?._id,
        mapping_type: 'manual',
        confidence: 0.9,
        is_verified: true,
      },
    ];

    // Telemart Category Mappings
    const telemartMappings = [
      {
        platform_id: telemart._id,
        platform_category: 'Mobile Phones',
        platform_category_path: 'Mobile Phones',
        our_category_id: electronics?._id,
        our_subcategory_id: mobilePhones?._id,
        mapping_type: 'manual',
        confidence: 1.0,
        is_verified: true,
      },
      {
        platform_id: telemart._id,
        platform_category: 'Smartphones',
        platform_category_path: 'Smartphones',
        our_category_id: electronics?._id,
        our_subcategory_id: mobilePhones?._id,
        mapping_type: 'manual',
        confidence: 1.0,
        is_verified: true,
      },
      {
        platform_id: telemart._id,
        platform_category: 'Laptops',
        platform_category_path: 'Computing > Laptops',
        our_category_id: electronics?._id,
        our_subcategory_id: laptops?._id,
        mapping_type: 'manual',
        confidence: 1.0,
        is_verified: true,
      },
    ];    // Combine all mappings
    const allMappings = [
      ...priceoyeMappings,
      ...darazMappings,
      ...telemartMappings,
    ].filter(mapping => mapping.our_category_id && mapping.our_subcategory_id);

    if (allMappings.length === 0) {
      logger.warn('⚠️ No valid category mappings to seed. Check if categories exist.');
      return [];
    }

    // Insert mappings
    const insertedMappings = await CategoryMapping.insertMany(allMappings);

    logger.info(`✅ Successfully seeded ${insertedMappings.length} category mappings`);
    return insertedMappings;
  } catch (error) {
    if (error.code === 11000) {
      logger.warn('⚠️ Some category mappings already exist (duplicates skipped)');
      return [];
    }
    logger.error('❌ Error seeding category mappings:', error);
    throw error;
  }
}

module.exports = { seedCategoryMappings };
