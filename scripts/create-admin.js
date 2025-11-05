#!/usr/bin/env node
/**
 * Create Admin User Script
 * 
 * Creates an admin user for the ShopWise platform
 * 
 * Usage:
 *   npm run create-admin
 *   node scripts/create-admin.js
 */

const dotenv = require('dotenv');
const path = require('path');
const mongoose = require('mongoose');
const readline = require('readline');

// Load environment variables
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const { logger } = require('../src/utils/logger');
const { connectDatabase } = require('../src/config/database');
const User = require('../src/models/user.model');

// Create readline interface for user input
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

/**
 * Prompt user for input
 */
const prompt = (question) => {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer);
    });
  });
};

/**
 * Create admin user
 */
const createAdmin = async () => {
  try {
    logger.info('🔐 Admin User Creation');
    logger.info('=====================');
    
    // Connect to database
    await connectDatabase();

    // Get admin details
    const name = await prompt('Enter admin name: ');
    const email = await prompt('Enter admin email: ');
    const password = await prompt('Enter admin password (min 8 characters): ');
    const phone = await prompt('Enter admin phone (optional): ');

    // Validate inputs
    if (!name || !email || !password) {
      logger.error('❌ Name, email, and password are required');
      process.exit(1);
    }

    if (password.length < 8) {
      logger.error('❌ Password must be at least 8 characters');
      process.exit(1);
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      logger.error(`❌ User with email ${email} already exists`);
      process.exit(1);
    }

    // Create admin user
    const admin = await User.create({
      name,
      email,
      password,
      phone: phone || undefined,
      language_preference: 'en',
      is_verified: true,
      is_active: true,
      preferences: {
        notification_preferences: {
          email: true,
          push: true,
          whatsapp: false,
        },
      },
    });

    logger.info('');
    logger.info('✅ Admin user created successfully!');
    logger.info('');
    logger.info('Admin Details:');
    logger.info(`   ID: ${admin._id}`);
    logger.info(`   Name: ${admin.name}`);
    logger.info(`   Email: ${admin.email}`);
    logger.info(`   Phone: ${admin.phone || 'N/A'}`);
    logger.info('');

    // Close connections
    rl.close();
    await mongoose.connection.close();
    
    process.exit(0);
  } catch (error) {
    logger.error('❌ Failed to create admin:', error);
    rl.close();
    process.exit(1);
  }
};

// Handle errors
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  rl.close();
  process.exit(1);
});

process.on('unhandledRejection', (error) => {
  logger.error('Unhandled Rejection:', error);
  rl.close();
  process.exit(1);
});

// Run the script
createAdmin();
