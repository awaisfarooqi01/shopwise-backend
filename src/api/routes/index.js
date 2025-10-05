const express = require('express');
const router = express.Router();

// Import route modules
// const v1Routes = require('./v1');

// API version 1
// router.use('/v1', v1Routes);

// Default route
router.get('/', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Welcome to ShopWise API',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      v1: '/api/v1',
      docs: '/api-docs',
    },
  });
});

module.exports = router;
