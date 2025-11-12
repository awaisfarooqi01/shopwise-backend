const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const mongoSanitize = require('express-mongo-sanitize');
const compression = require('compression');

const config = require('./config');
const routes = require('./api/routes');
const errorHandler = require('./api/middlewares/error-handler.middleware');
const { logger } = require('./utils/logger');

// Load all models (important for populate to work)
require('./models');

// Create Express app
const app = express();

// Security middleware
app.use(helmet());

// CORS configuration
app.use(cors({
  origin: config.cors.origin,
  credentials: true,
}));

// Body parser
app.use(express.json({ limit: `${config.pagination.defaultPageSize}mb` }));
app.use(express.urlencoded({ extended: true, limit: `${config.pagination.defaultPageSize}mb` }));

// Data sanitization against NoSQL query injection
app.use(mongoSanitize());

// Compression middleware
app.use(compression());

// Request logging (development only)
if (process.env.NODE_ENV === 'development') {
  app.use((req, res, next) => {
    logger.info(`${req.method} ${req.path}`);
    next();
  });
}

// API routes
app.use('/api', routes);

// 404 handler
app.all('*', (req, res) => {
  res.status(404).json({
    status: 'error',
    message: `Can't find ${req.originalUrl} on this server!`,
  });
});

// Global error handler
app.use(errorHandler);

module.exports = app;
