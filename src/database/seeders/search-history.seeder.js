/**
 * Search History Seeder
 * Seeds sample search history for users
 */

const SearchHistory = require('../../models/search-history.model');
const { logger } = require('../../utils/logger');

const searchQueries = [
  'Samsung Galaxy',
  'iPhone 15',
  'laptop',
  'gaming laptop',
  'HP laptop',
  'mobile phone under 50000',
  'wireless headphones',
  'smart watch',
  'camera',
  'tablet',
  'Xiaomi phone',
  'kurta shalwar',
  'men shoes',
  'women handbag',
];

const generateSearchHistory = (users, products, categories) => {
  const searchHistory = [];
  const now = new Date();

  users.forEach((user) => {
    // Generate 3-8 search records per user
    const searchCount = 3 + Math.floor(Math.random() * 6);

    for (let i = 0; i < searchCount; i++) {
      const query = searchQueries[Math.floor(Math.random() * searchQueries.length)];
      
      // Random date in the last 30 days
      const timestamp = new Date(now);
      timestamp.setDate(timestamp.getDate() - Math.floor(Math.random() * 30));

      // Random category filter (50% chance)
      const randomCategory = Math.random() > 0.5 && categories.length > 0
        ? categories[Math.floor(Math.random() * categories.length)]
        : null;

      // Random clicked products (0-3 products)
      const clickedCount = Math.floor(Math.random() * 4);
      const clickedProducts = [];
      
      for (let j = 0; j < clickedCount && j < products.length; j++) {
        const randomProduct = products[Math.floor(Math.random() * products.length)];
        clickedProducts.push({
          product_id: randomProduct._id,
          position: j + 1,
          timestamp: new Date(timestamp.getTime() + j * 60000), // 1 min apart
        });
      }

      searchHistory.push({
        user_id: user._id,
        query,
        filters: {
          category_id: randomCategory?._id,
          category_name: randomCategory?.name,
          min_price: Math.random() > 0.7 ? Math.floor(Math.random() * 50000) : undefined,
          max_price: Math.random() > 0.7 ? Math.floor(Math.random() * 200000) + 50000 : undefined,
          results_count: Math.floor(Math.random() * 50) + 10,
        },
        clicked_products: clickedProducts.length > 0 ? clickedProducts : undefined,
        timestamp,
      });
    }
  });

  return searchHistory;
};

const seedSearchHistory = async (users, products, categories) => {
  try {
    logger.info('🌱 Seeding search history...');

    // Clear existing search history
    await SearchHistory.deleteMany({});

    // Generate and insert search history
    const searchHistory = generateSearchHistory(users, products, categories);
    const createdSearchHistory = await SearchHistory.insertMany(searchHistory);

    logger.info(`✅ Successfully seeded ${createdSearchHistory.length} search history records`);
    return createdSearchHistory;
  } catch (error) {
    logger.error('Error seeding search history:', error);
    throw error;
  }
};

module.exports = { seedSearchHistory };
