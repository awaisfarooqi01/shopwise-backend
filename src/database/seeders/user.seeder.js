/**
 * User Seeder
 * Seeds test users with various preferences
 */

const User = require('../../models/user.model');
const { logger } = require('../../utils/logger');

const users = [
  {
    email: 'admin@shopwise.pk',
    phone: '+923001234567',
    password: 'Admin@123',
    name: 'Admin User',
    language_preference: 'en',
    preferences: {
      preferred_brands: ['Samsung', 'Apple', 'Nike'],
      notification_preferences: {
        email: true,
        push: true,
        whatsapp: false,
      },
    },
    is_verified: true,
  },
  {
    email: 'ali.khan@example.com',
    phone: '+923217654321',
    password: 'User@123',
    name: 'Ali Khan',
    language_preference: 'ur',
    preferences: {
      preferred_brands: ['Xiaomi', 'Realme', 'Vivo'],
      notification_preferences: {
        email: true,
        push: true,
        whatsapp: true,
      },
    },
    is_verified: true,
  },
  {
    email: 'fatima.ahmed@example.com',
    phone: '+923331234567',
    password: 'User@123',
    name: 'Fatima Ahmed',
    language_preference: 'en',
    preferences: {
      preferred_brands: ['Zara', 'H&M', 'Khaadi'],
      notification_preferences: {
        email: true,
        push: false,
        whatsapp: true,
      },
    },
    is_verified: true,
  },
  {
    email: 'hassan.raza@example.com',
    phone: '+923451234567',
    password: 'User@123',
    name: 'Hassan Raza',
    language_preference: 'en',
    preferences: {
      preferred_brands: ['HP', 'Dell', 'Lenovo'],
      notification_preferences: {
        email: true,
        push: true,
        whatsapp: false,
      },
    },
    is_verified: false,
  },
  {
    email: 'ayesha.malik@example.com',
    phone: '+923101234567',
    password: 'User@123',
    name: 'Ayesha Malik',
    language_preference: 'ur',
    preferences: {
      preferred_brands: ['Khaadi', 'Sapphire', 'Gul Ahmed'],
      notification_preferences: {
        email: true,
        push: true,
        whatsapp: true,
      },
    },
    is_verified: true,
  },
];

const seedUsers = async (categories = []) => {
  try {
    logger.info('🌱 Seeding users...');

    // Clear existing users
    await User.deleteMany({});

    // Add category interests if categories provided
    if (categories.length > 0) {
      users.forEach((user, index) => {
        // Assign 2-3 random categories to each user
        const categoryCount = 2 + Math.floor(Math.random() * 2);
        user.preferences.categories_of_interest = [];
        
        for (let i = 0; i < categoryCount; i++) {
          const randomCategory = categories[Math.floor(Math.random() * categories.length)];
          if (!user.preferences.categories_of_interest.includes(randomCategory._id)) {
            user.preferences.categories_of_interest.push(randomCategory._id);
          }
        }
      });
    }

    // Insert users
    const createdUsers = await User.insertMany(users);

    logger.info(`✅ Successfully seeded ${createdUsers.length} users`);
    return createdUsers;
  } catch (error) {
    logger.error('Error seeding users:', error);
    throw error;
  }
};

module.exports = { seedUsers };
