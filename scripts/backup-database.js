#!/usr/bin/env node
/**
 * Database Backup Script
 * 
 * Creates a backup of the MongoDB database
 * 
 * Usage:
 *   node scripts/backup-database.js
 */

const { exec } = require('child_process');
const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const { logger } = require('../src/utils/logger');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/shopwise';
const BACKUP_DIR = path.join(__dirname, '..', 'backups');

/**
 * Create backup directory if it doesn't exist
 */
const ensureBackupDir = () => {
  if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
    logger.info(`Created backup directory: ${BACKUP_DIR}`);
  }
};

/**
 * Create database backup
 */
const createBackup = () => {
  try {
    ensureBackupDir();

    const timestamp = new Date().toISOString().replace(/:/g, '-').split('.')[0];
    const backupPath = path.join(BACKUP_DIR, `backup-${timestamp}`);

    logger.info('📦 Creating database backup...');
    logger.info(`   URI: ${MONGODB_URI}`);
    logger.info(`   Backup path: ${backupPath}`);

    const command = `mongodump --uri="${MONGODB_URI}" --out="${backupPath}"`;

    exec(command, (error, stdout, stderr) => {
      if (error) {
        logger.error('❌ Backup failed:', error);
        return;
      }

      if (stderr) {
        logger.warn('Backup warnings:', stderr);
      }

      logger.info('✅ Backup created successfully!');
      logger.info(`   Location: ${backupPath}`);
    });
  } catch (error) {
    logger.error('❌ Backup failed:', error);
    process.exit(1);
  }
};

// Run backup
createBackup();
