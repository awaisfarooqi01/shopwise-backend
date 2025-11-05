#!/usr/bin/env node
/**
 * Database Restore Script
 * 
 * Restores MongoDB database from a backup
 * 
 * Usage:
 *   node scripts/restore-database.js <backup-folder-name>
 *   Example: node scripts/restore-database.js backup-2024-11-03T10-30-00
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
 * Restore database from backup
 */
const restoreBackup = (backupName) => {
  try {
    if (!backupName) {
      logger.error('❌ Please provide backup folder name');
      logger.info('Usage: node scripts/restore-database.js <backup-folder-name>');
      process.exit(1);
    }

    const backupPath = path.join(BACKUP_DIR, backupName);

    if (!fs.existsSync(backupPath)) {
      logger.error(`❌ Backup not found: ${backupPath}`);
      process.exit(1);
    }

    logger.info('📥 Restoring database from backup...');
    logger.info(`   URI: ${MONGODB_URI}`);
    logger.info(`   Backup path: ${backupPath}`);

    const command = `mongorestore --uri="${MONGODB_URI}" --drop "${backupPath}"`;

    exec(command, (error, stdout, stderr) => {
      if (error) {
        logger.error('❌ Restore failed:', error);
        return;
      }

      if (stderr) {
        logger.warn('Restore warnings:', stderr);
      }

      logger.info('✅ Database restored successfully!');
    });
  } catch (error) {
    logger.error('❌ Restore failed:', error);
    process.exit(1);
  }
};

// Get backup name from command line
const backupName = process.argv[2];
restoreBackup(backupName);
