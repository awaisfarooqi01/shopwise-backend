#!/usr/bin/env node
/**
 * Database Connection Test
 * 
 * Quick test to verify MongoDB connection
 */

const dotenv = require('dotenv');
const path = require('path');
const mongoose = require('mongoose');

// Load environment variables
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const config = require('../src/config');
const { logger } = require('../src/utils/logger');

const testConnection = async () => {
  try {
    logger.info('🔌 Testing MongoDB connection...');
    logger.info(`   URI: ${config.mongodb.uri.replace(/:[^:@]+@/, ':****@')}`);

    await mongoose.connect(config.mongodb.uri, config.mongodb.options);

    logger.info('✅ MongoDB connection successful!');
    logger.info(`   Database: ${mongoose.connection.db.databaseName}`);
    logger.info(`   Host: ${mongoose.connection.host}`);

    // List collections
    const collections = await mongoose.connection.db.listCollections().toArray();
    logger.info(`   Collections: ${collections.length}`);
    
    if (collections.length > 0) {
      logger.info('   Available collections:');
      collections.forEach(col => {
        logger.info(`     - ${col.name}`);
      });
    }

    await mongoose.connection.close();
    logger.info('📊 Connection closed');

    process.exit(0);
  } catch (error) {
    logger.error('❌ Connection failed:', error.message);
    process.exit(1);
  }
};

testConnection();
