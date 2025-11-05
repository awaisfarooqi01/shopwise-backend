/**
 * Models Index
 * Central export for all Mongoose models
 */

const Platform = require('./platform.model');
const Category = require('./category.model');
const User = require('./user.model');
const Product = require('./product.model');
const Review = require('./review.model');
const SaleHistory = require('./sale-history.model');
const SearchHistory = require('./search-history.model');
const Alert = require('./alert.model');
const Notification = require('./notification.model');

module.exports = {
  Platform,
  Category,
  User,
  Product,
  Review,
  SaleHistory,
  SearchHistory,
  Alert,
  Notification,
};
