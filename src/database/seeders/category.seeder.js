/**
 * Category Seeder
 * Seeds hierarchical product categories
 */

const Category = require('../../models/category.model');
const { logger } = require('../../utils/logger');

const categories = [
  // Root categories (level 0)
  {
    name: 'Electronics',
    level: 0,
    icon: '📱',
    parent_category_id: null,
    path: [],
  },
  {
    name: 'Fashion',
    level: 0,
    icon: '👗',
    parent_category_id: null,
    path: [],
  },
  {
    name: 'Home & Living',
    level: 0,
    icon: '🏠',
    parent_category_id: null,
    path: [],
  },
  {
    name: 'Beauty & Health',
    level: 0,
    icon: '💄',
    parent_category_id: null,
    path: [],
  },
  {
    name: 'Sports & Outdoors',
    level: 0,
    icon: '⚽',
    parent_category_id: null,
    path: [],
  },
  {
    name: 'Books & Media',
    level: 0,
    icon: '📚',
    parent_category_id: null,
    path: [],
  },
];

// Subcategories will be added after root categories are created
const subcategories = {
  Electronics: [
    'Mobile Phones',
    'Laptops',
    'Tablets',
    'Smart Watches',
    'Headphones',
    'Cameras',
    'Gaming Consoles',
    'Smart TVs',
    'Power Banks',
    'Accessories',
  ],
  Fashion: [
    'Men\'s Clothing',
    'Women\'s Clothing',
    'Kids\' Clothing',
    'Shoes',
    'Bags',
    'Watches',
    'Jewelry',
    'Sunglasses',
  ],
  'Home & Living': [
    'Furniture',
    'Kitchen & Dining',
    'Home Decor',
    'Bedding',
    'Storage',
    'Lighting',
    'Garden',
  ],
  'Beauty & Health': [
    'Skincare',
    'Makeup',
    'Fragrances',
    'Hair Care',
    'Personal Care',
    'Vitamins & Supplements',
  ],
  'Sports & Outdoors': [
    'Exercise & Fitness',
    'Cricket',
    'Football',
    'Cycling',
    'Camping',
    'Outdoor Clothing',
  ],
  'Books & Media': [
    'Books',
    'eBooks',
    'Audiobooks',
    'Movies',
    'Music',
  ],
};

const seedCategories = async () => {
  try {
    logger.info('🌱 Seeding categories...');

    // Clear existing categories
    await Category.deleteMany({});

    // Insert root categories
    const rootCategories = await Category.insertMany(categories);
    logger.info(`✅ Created ${rootCategories.length} root categories`);

    // Create subcategories
    const subcategoryDocs = [];
    for (const rootCategory of rootCategories) {
      const subs = subcategories[rootCategory.name] || [];
      
      for (const subName of subs) {
        subcategoryDocs.push({
          name: subName,
          parent_category_id: rootCategory._id,
          level: 1,
          path: [rootCategory._id],
          is_active: true,
        });
      }
    }

    const createdSubcategories = await Category.insertMany(subcategoryDocs);
    logger.info(`✅ Created ${createdSubcategories.length} subcategories`);

    const totalCategories = rootCategories.length + createdSubcategories.length;
    logger.info(`✅ Successfully seeded ${totalCategories} categories`);

    return { rootCategories, subcategories: createdSubcategories };
  } catch (error) {
    logger.error('Error seeding categories:', error);
    throw error;
  }
};

module.exports = { seedCategories };
