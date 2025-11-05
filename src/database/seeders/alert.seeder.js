/**
 * Alert Seeder
 * Seeds sample price alerts for users
 */

const Alert = require('../../models/alert.model');
const { logger } = require('../../utils/logger');

const generateAlerts = (users, products) => {
  const alerts = [];

  users.forEach((user) => {
    // Generate 1-3 alerts per user
    const alertCount = 1 + Math.floor(Math.random() * 3);

    for (let i = 0; i < alertCount && i < products.length; i++) {
      const product = products[i % products.length];
      
      // Random alert type
      const alertTypes = ['price_drop', 'back_in_stock', 'sale_event'];
      const alertType = alertTypes[Math.floor(Math.random() * alertTypes.length)];

      // Target price (10-30% below current price for price_drop alerts)
      const targetPrice = alertType === 'price_drop'
        ? Math.floor(product.price * (0.7 + Math.random() * 0.2))
        : undefined;

      alerts.push({
        user_id: user._id,
        product_id: product._id,
        alert_type: alertType,
        target_price: targetPrice,
        notification_channels: {
          email: true,
          sms: Math.random() > 0.5,
          push: true,
        },
        is_active: Math.random() > 0.2, // 80% active
        triggered_at: Math.random() > 0.7 ? new Date() : undefined, // 30% triggered
      });
    }
  });

  return alerts;
};

const seedAlerts = async (users, products) => {
  try {
    logger.info('🌱 Seeding alerts...');

    // Clear existing alerts
    await Alert.deleteMany({});

    // Generate and insert alerts
    const alerts = generateAlerts(users, products);
    const createdAlerts = await Alert.insertMany(alerts);

    logger.info(`✅ Successfully seeded ${createdAlerts.length} alerts`);
    return createdAlerts;
  } catch (error) {
    logger.error('Error seeding alerts:', error);
    throw error;
  }
};

module.exports = { seedAlerts };
