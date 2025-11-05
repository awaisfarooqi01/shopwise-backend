const dotenv = require('dotenv');
const path = require('path');

// Load env vars
dotenv.config({ path: path.join(__dirname, '..', '..', '.env') });

module.exports = {
  // App
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 5000,
    // Database
  mongodb: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/shopwise',
    options: {
      // useNewUrlParser and useUnifiedTopology are deprecated in MongoDB driver v4+
      // They are no longer needed
    },
  },
  
  // Redis
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
    password: process.env.REDIS_PASSWORD || null,
  },
  
  // JWT
  jwt: {
    secret: process.env.JWT_SECRET || 'your-secret-key',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'your-refresh-secret',
    expire: process.env.JWT_EXPIRE || '7d',
    refreshExpire: process.env.JWT_REFRESH_EXPIRE || '30d',
  },
  
  // CORS
  cors: {
    origin: process.env.CORS_ORIGIN || '*',
  },
  
  // Rate Limit
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 900000,
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10) || 100,
  },
  
  // Email
  email: {
    host: process.env.EMAIL_HOST,
    port: parseInt(process.env.EMAIL_PORT, 10) || 587,
    user: process.env.EMAIL_USER,
    password: process.env.EMAIL_PASSWORD,
    from: process.env.EMAIL_FROM || 'noreply@shopwise.com',
  },
  
  // ML API
  mlApi: {
    url: process.env.ML_API_URL || 'http://localhost:8000',
    key: process.env.ML_API_KEY,
  },
  
  // Pagination
  pagination: {
    defaultPageSize: parseInt(process.env.DEFAULT_PAGE_SIZE, 10) || 20,
    maxPageSize: parseInt(process.env.MAX_PAGE_SIZE, 10) || 100,
  },
  
  // Cache TTL
  cache: {
    short: parseInt(process.env.CACHE_TTL_SHORT, 10) || 300,
    medium: parseInt(process.env.CACHE_TTL_MEDIUM, 10) || 1800,
    long: parseInt(process.env.CACHE_TTL_LONG, 10) || 3600,
  },
};
