/**
 * Database Utilities
 * Helper functions for database operations
 */

const mongoose = require('mongoose');
const { logger } = require('../utils/logger');

/**
 * Check database health
 */
const checkDatabaseHealth = async () => {
  try {
    const state = mongoose.connection.readyState;
    const states = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting',
    };

    return {
      status: states[state],
      host: mongoose.connection.host,
      name: mongoose.connection.name,
      port: mongoose.connection.port,
      isConnected: state === 1,
    };
  } catch (error) {
    logger.error('Error checking database health:', error);
    return {
      status: 'error',
      isConnected: false,
      error: error.message,
    };
  }
};

/**
 * Get collection statistics
 */
const getCollectionStats = async (collectionName) => {
  try {
    const stats = await mongoose.connection.db
      .collection(collectionName)
      .stats();

    return {
      collection: collectionName,
      count: stats.count,
      size: stats.size,
      avgObjSize: stats.avgObjSize,
      storageSize: stats.storageSize,
      indexes: stats.nindexes,
    };
  } catch (error) {
    logger.error(`Error getting stats for ${collectionName}:`, error);
    throw error;
  }
};

/**
 * Get all database statistics
 */
const getDatabaseStats = async () => {
  try {
    const models = require('../models');
    const stats = [];

    for (const [modelName, Model] of Object.entries(models)) {
      const count = await Model.countDocuments();
      stats.push({
        model: modelName,
        collection: Model.collection.name,
        count,
      });
    }

    return stats;
  } catch (error) {
    logger.error('Error getting database stats:', error);
    throw error;
  }
};

/**
 * Drop all collections (use with caution!)
 */
const dropAllCollections = async () => {
  try {
    const collections = await mongoose.connection.db
      .listCollections()
      .toArray();

    for (const collection of collections) {
      await mongoose.connection.db.dropCollection(collection.name);
      logger.info(`Dropped collection: ${collection.name}`);
    }

    logger.info('All collections dropped');
  } catch (error) {
    logger.error('Error dropping collections:', error);
    throw error;
  }
};

/**
 * Create indexes for all models
 */
const createIndexes = async () => {
  try {
    const models = require('../models');
    
    for (const [modelName, Model] of Object.entries(models)) {
      await Model.createIndexes();
      logger.info(`Created indexes for ${modelName}`);
    }

    logger.info('All indexes created');
  } catch (error) {
    logger.error('Error creating indexes:', error);
    throw error;
  }
};

/**
 * Validate all documents in a collection
 */
const validateCollection = async (Model) => {
  try {
    const documents = await Model.find();
    const errors = [];

    for (const doc of documents) {
      try {
        await doc.validate();
      } catch (error) {
        errors.push({
          id: doc._id,
          errors: error.errors,
        });
      }
    }

    return {
      collection: Model.collection.name,
      total: documents.length,
      valid: documents.length - errors.length,
      invalid: errors.length,
      errors,
    };
  } catch (error) {
    logger.error(`Error validating collection:`, error);
    throw error;
  }
};

module.exports = {
  checkDatabaseHealth,
  getCollectionStats,
  getDatabaseStats,
  dropAllCollections,
  createIndexes,
  validateCollection,
};
