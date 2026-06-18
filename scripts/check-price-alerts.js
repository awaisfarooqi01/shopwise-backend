const mongoose = require('mongoose');
require('dotenv').config({ path: 'e:/University Work/FYP/code/shopwise-backend/.env' });

// Register models
require('../src/models/index.js');
const notificationService = require('../src/services/notification/notification.service');

const uri = process.env.MONGODB_URI;

async function checkAlerts() {
  if (!uri) {
    console.error("MONGODB_URI is not defined in .env!");
    process.exit(1);
  }

  console.log("Connecting to MongoDB Atlas...");
  await mongoose.connect(uri);
  console.log("Connected successfully.");

  console.log("Evaluating active price and availability alerts...");
  const result = await notificationService.checkActivePriceAlerts();

  console.log(`Alert checking complete. Triggered and notified ${result.triggeredCount} alerts.`);
  await mongoose.disconnect();
  console.log("Disconnected from MongoDB.");
}

checkAlerts().catch((err) => {
  console.error("Error running alert checker script:", err);
  mongoose.disconnect();
});
