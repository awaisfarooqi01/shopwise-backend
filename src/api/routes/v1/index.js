/**
 * API v1 Routes
 * Central routing for all v1 endpoints
 */

const express = require('express');
const authRoutes = require('./auth.routes');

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

// TODO: Add more routes as they are created
// router.use('/products', productRoutes);
// router.use('/users', userRoutes);
// router.use('/categories', categoryRoutes);
// router.use('/reviews', reviewRoutes);

module.exports = router;
