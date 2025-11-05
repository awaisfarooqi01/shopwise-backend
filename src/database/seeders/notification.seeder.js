/**
 * Notification Seeder
 * Seeds sample notifications for users
 */

const Notification = require('../../models/notification.model');
const { logger } = require('../../utils/logger');

const notificationTemplates = [
  {
    type: 'price_drop',
    title: 'Price Drop Alert!',
    message: 'The price of {product} has dropped to PKR {price}',
    channel: 'push',
  },
  {
    type: 'price_drop',
    title: 'Great Deal Alert',
    message: '{product} is now available at PKR {price} - Save {discount}%!',
    channel: 'email',
  },
  {
    type: 'stock_available',
    title: 'Back in Stock',
    message: '{product} is now back in stock!',
    channel: 'push',
  },
  {
    type: 'sale_event',
    title: 'Flash Sale Starting Soon!',
    message: 'Don\'t miss out on our {event} sale starting tomorrow!',
    channel: 'push',
  },
  {
    type: 'system',
    title: 'Welcome to ShopWise!',
    message: 'Thank you for joining ShopWise. Start tracking your favorite products now!',
    channel: 'email',
  },
];

const generateNotifications = (users, products, alerts) => {
  const notifications = [];
  const now = new Date();

  users.forEach((user, userIndex) => {
    // Generate 2-5 notifications per user
    const notifCount = 2 + Math.floor(Math.random() * 4);

    for (let i = 0; i < notifCount; i++) {
      const template = notificationTemplates[Math.floor(Math.random() * notificationTemplates.length)];
      
      // Random date in the last 15 days
      const sentAt = new Date(now);
      sentAt.setDate(sentAt.getDate() - Math.floor(Math.random() * 15));

      // Related alert (if price_drop or stock_available)
      const relatedAlert = (template.type === 'price_drop' || template.type === 'stock_available')
        && alerts.length > 0
        ? alerts.find(a => a.user_id.equals(user._id))
        : undefined;

      // Related product
      const product = products.length > 0
        ? products[i % products.length]
        : null;

      // Build notification data
      const data = new Map();
      if (product) {
        data.set('product_id', product._id.toString());
        data.set('product_name', product.name);
        data.set('product_price', product.price);
        data.set('product_url', product.original_url);
        
        if (product.sale_percentage) {
          data.set('discount', product.sale_percentage);
        }
      }

      // Replace placeholders in message
      let message = template.message;
      if (product) {
        message = message.replace('{product}', product.name);
        message = message.replace('{price}', product.price.toLocaleString());
        message = message.replace('{discount}', product.sale_percentage || 10);
      }
      message = message.replace('{event}', 'Black Friday');

      // Random read status (60% read)
      const isRead = Math.random() > 0.4;

      notifications.push({
        user_id: user._id,
        alert_id: relatedAlert?._id,
        type: template.type,
        channel: template.channel,
        title: template.title,
        message,
        data: data.size > 0 ? data : undefined,
        sent_at: sentAt,
        delivered: Math.random() > 0.05, // 95% delivered
        read_at: isRead ? new Date(sentAt.getTime() + Math.random() * 86400000) : undefined, // Read within 24h
      });
    }
  });

  return notifications;
};

const seedNotifications = async (users, products, alerts) => {
  try {
    logger.info('🌱 Seeding notifications...');

    // Clear existing notifications
    await Notification.deleteMany({});

    // Generate and insert notifications
    const notifications = generateNotifications(users, products, alerts);
    const createdNotifications = await Notification.insertMany(notifications);

    logger.info(`✅ Successfully seeded ${createdNotifications.length} notifications`);
    return createdNotifications;
  } catch (error) {
    logger.error('Error seeding notifications:', error);
    throw error;
  }
};

module.exports = { seedNotifications };
