#!/usr/bin/env node
/**
 * Database Seeder Script
 * 
 * Usage:
 *   npm run seed              - Seed all collections
 *   node scripts/seed-database.js --clear  - Clear all data
 *   node scripts/seed-database.js --help   - Show help
 */

const dotenv = require('dotenv');
const path = require('path');
const mongoose = require('mongoose');

// Load environment variables
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const { logger } = require('../src/utils/logger');
const { connectDatabase } = require('../src/config/database');
const { seedAll, clearAll } = require('../src/database/seeders');

// Parse command line arguments
const args = process.argv.slice(2);
const shouldClear = args.includes('--clear');
const showHelp = args.includes('--help') || args.includes('-h');

/**
 * Display help message
 */
const displayHelp = () => {
  console.log(`
📦 ShopWise Database Seeder
===========================

Usage:
  npm run seed                      Seed all collections with sample data
  node scripts/seed-database.js     Same as above
  
Options:
  --clear                           Clear all collections without seeding
  --help, -h                        Show this help message

Examples:
  npm run seed                      Seed database with all sample data
  node scripts/seed-database.js --clear   Clear all data from database

Note: This will delete existing data before seeding!
  `);
};

/**
 * Main seeder function
 */
const runSeeder = async () => {
  try {
    // Show help if requested
    if (showHelp) {
      displayHelp();
      process.exit(0);
    }

    logger.info('🚀 Starting database seeder...');
    
    // Connect to database
    await connectDatabase();

    if (shouldClear) {
      // Clear all data
      await clearAll();
      logger.info('✅ Database cleared successfully');
    } else {
      // Seed all collections
      const result = await seedAll();
      
      logger.info('');
      logger.info('🎉 Database seeded successfully!');
      logger.info('');
      logger.info('👤 Test User Credentials:');
      logger.info('   Email: admin@shopwise.pk');
      logger.info('   Password: Admin@123');
      logger.info('');
      logger.info('   Email: ali.khan@example.com');
      logger.info('   Password: User@123');
      logger.info('');
    }

    // Close database connection
    await mongoose.connection.close();
    logger.info('📊 Database connection closed');
    
    process.exit(0);
  } catch (error) {
    logger.error('❌ Seeder failed:', error);
    process.exit(1);
  }
};

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (error) => {
  logger.error('Unhandled Rejection:', error);
  process.exit(1);
});

// Run the seeder
runSeeder();
