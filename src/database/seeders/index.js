/**
 * Master Seeder
 * Orchestrates all database seeders in correct order
 */

const { seedPlatforms } = require('./platform.seeder');
const { seedCategories } = require('./category.seeder');
const { seedBrands } = require('./brand.seeder');
const { seedCategoryMappings } = require('./category-mapping.seeder');
const { seedUsers } = require('./user.seeder');
const { seedProducts } = require('./product.seeder');
const { seedReviews } = require('./review.seeder');
const { seedSaleHistory } = require('./sale-history.seeder');
const { logger } = require('../../utils/logger');

/**
 * Run all seeders in correct order
 */
const seedAll = async () => {
  try {
    logger.info('🌱 Starting database seeding...');
    logger.info('=====================================');

    // 1. Seed platforms (no dependencies)
    const platforms = await seedPlatforms();

    // 2. Seed categories (no dependencies)
    const { rootCategories, subcategories } = await seedCategories();
    const allCategories = [...rootCategories, ...subcategories];

    // 3. Seed brands (no dependencies)
    const brands = await seedBrands();

    // 4. Seed category mappings (depends on platforms and categories)
    const categoryMappings = await seedCategoryMappings();

    // 5. Seed users (depends on categories for interests)
    const users = await seedUsers(allCategories);

    // 6. Seed products (depends on platforms, categories, and brands)
    const products = await seedProducts(platforms, allCategories, brands);

    // 7. Seed reviews (depends on products)
    const reviews = await seedReviews(products);

    // 8. Seed sale history (depends on products)
    const saleHistory = await seedSaleHistory(products);

    logger.info('=====================================');
    logger.info('✅ Database seeding completed successfully!');
    logger.info('');
    logger.info('📊 Seeding Summary:');
    logger.info(`   Platforms: ${platforms.length}`);
    logger.info(`   Categories: ${allCategories.length}`);
    logger.info(`   Brands: ${brands.length}`);
    logger.info(`   Category Mappings: ${categoryMappings.length}`);
    logger.info(`   Users: ${users.length}`);
    logger.info(`   Products: ${products.length}`);
    logger.info(`   Reviews: ${reviews.length}`);
    logger.info(`   Sale History Records: ${saleHistory.length}`);
    logger.info('=====================================');

    return {
      platforms,
      categories: allCategories,
      brands,
      categoryMappings,
      users,
      products,
      reviews,
      saleHistory,
    };
  } catch (error) {
    logger.error('❌ Error during database seeding:', error);
    throw error;
  }
};


/**
 * Clear all collections
 */
const clearAll = async () => {
  const models = require('../../models');
  
  try {
    logger.info('🗑️  Clearing all collections...');

    for (const [modelName, Model] of Object.entries(models)) {
      await Model.deleteMany({});
      logger.info(`   ✓ Cleared ${modelName}`);
    }

    logger.info('✅ All collections cleared');
  } catch (error) {
    logger.error('Error clearing collections:', error);
    throw error;
  }
};

module.exports = {
  seedAll,
  clearAll,
  seedPlatforms,
  seedCategories,
  seedBrands,
  seedCategoryMappings,
  seedUsers,
  seedProducts,
  seedReviews,
  seedSaleHistory,
};
