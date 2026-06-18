/**
 * Check Price & Stock Alerts Post-Scraping Script
 * Checks active alerts against current product prices and stock statuses,
 * creating in-app notification records for triggered items.
 */

const mongoose = require('mongoose');
require('dotenv').config({ path: 'e:/University Work/FYP/code/shopwise-backend/.env' });

// Register models
require('../src/models/index.js');

const Alert = mongoose.model('Alert');
const Product = mongoose.model('Product');
const Notification = mongoose.model('Notification');

const uri = process.env.MONGODB_URI;

async function checkAlerts() {
  if (!uri) {
    console.error("MONGODB_URI is not defined in .env!");
    process.exit(1);
  }

  console.log("Connecting to MongoDB Atlas...");
  await mongoose.connect(uri);
  console.log("Connected successfully.");

  // Fetch all active alerts
  console.log("Fetching active alerts...");
  const activeAlerts = await Alert.find({ is_active: true })
    .populate('product_id')
    .lean();

  console.log(`Found ${activeAlerts.length} active alerts to evaluate.`);

  let triggeredCount = 0;

  for (const alert of activeAlerts) {
    const product = alert.product_id;
    if (!product) {
      console.warn(`Product not found for alert ${alert._id}. Skipping.`);
      continue;
    }

    let shouldTrigger = false;
    let notificationType = 'price_drop';
    let title = 'Alert Triggered';
    let message = '';

    const currentPrice = Number(product.sale_price ?? product.price) || 0;
    const availability = String(product.availability || '').toLowerCase();

    if (alert.alert_type === 'price_drop') {
      const targetPrice = Number(alert.target_price) || 0;
      if (currentPrice > 0 && currentPrice <= targetPrice) {
        shouldTrigger = true;
        notificationType = 'price_drop';
        title = 'Price Drop Alert! 📉';
        message = `Great news! The price of "${product.name}" has dropped to PKR ${currentPrice.toLocaleString()} (your target was PKR ${targetPrice.toLocaleString()}).`;
      }
    } else if (alert.alert_type === 'back_in_stock') {
      const isAvailable = availability === 'in stock' || availability === 'in_stock';
      if (isAvailable) {
        shouldTrigger = true;
        notificationType = 'stock_available';
        title = 'Back in Stock! 🛒';
        message = `Good news! "${product.name}" is now back in stock and available for purchase.`;
      }
    }

    if (shouldTrigger) {
      console.log(`Triggering alert ${alert._id} for user ${alert.user_id} and product "${product.name}"`);

      // 1. Create notification in database
      const notificationData = {
        user_id: alert.user_id,
        alert_id: alert._id,
        type: notificationType,
        channel: 'push', // In-app notification
        title,
        message,
        data: {
          product_id: product._id.toString(),
          product_name: product.name,
          current_price: currentPrice,
          target_price: alert.target_price || 0,
        },
        sent_at: new Date(),
        delivered: false,
      };

      await Notification.create(notificationData);

      // 2. Mark the alert as triggered (inactive)
      await Alert.findByIdAndUpdate(alert._id, {
        is_active: false,
        triggered_at: new Date(),
      });

      triggeredCount++;
    }
  }

  console.log(`Alert checking complete. Triggered and notified ${triggeredCount} alerts.`);
  await mongoose.disconnect();
  console.log("Disconnected from MongoDB.");
}

checkAlerts().catch((err) => {
  console.error("Error running alert checker script:", err);
  mongoose.disconnect();
});
