/**
 * API v1 Routes
 * Central routing for all v1 endpoints
 */

const express = require('express');
const authRoutes = require('./auth.routes');
const productRoutes = require('./product.routes');
const categoryRoutes = require('./category.routes');
const reviewRoutes = require('./review.routes');
const userRoutes = require('./user.routes');
const searchRoutes = require('./search.routes');
const platformRoutes = require('./platform.routes');
const brandRoutes = require('./brand.routes');
const categoryMappingRoutes = require('./category-mapping.routes');
const rankingRoutes = require('./ranking.routes');
const alertRoutes = require('./alert.routes');
const wishlistRoutes = require('./wishlist.routes');
const notificationRoutes = require('./notification.routes');

const router = express.Router();

// Health check endpoint
router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'ShopWise API v1 is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// Mount routes
router.use('/auth', authRoutes);
router.use('/products', productRoutes);
router.use('/categories', categoryRoutes);
router.use('/reviews', reviewRoutes);
router.use('/users', userRoutes);
router.use('/search', searchRoutes);
router.use('/platforms', platformRoutes);
router.use('/brands', brandRoutes);
router.use('/category-mappings', categoryMappingRoutes);
router.use('/ranking', rankingRoutes);
router.use('/alerts', alertRoutes);
router.use('/wishlist', wishlistRoutes);
router.use('/notifications', notificationRoutes);

module.exports = router;