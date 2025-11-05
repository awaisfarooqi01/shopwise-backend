/**
 * Sale History Seeder
 * Seeds historical price data for products
 */

const SaleHistory = require('../../models/sale-history.model');
const { logger } = require('../../utils/logger');

const saleEvents = [
  { name: 'Black Friday', month: 10, discount: 25 },
  { name: '11.11 Sale', month: 10, discount: 30 },
  { name: 'Year End Sale', month: 11, discount: 20 },
  { name: 'Summer Sale', month: 5, discount: 15 },
  { name: 'Ramadan Sale', month: 2, discount: 18 },
  { name: 'Eid Sale', month: 3, discount: 22 },
];

const generateSaleHistory = (products) => {
  const saleHistory = [];
  const now = new Date();

  products.forEach((product) => {
    const basePrice = product.price;
    
    // Generate price history for last 12 months
    for (let monthsAgo = 12; monthsAgo >= 0; monthsAgo--) {
      const timestamp = new Date(now);
      timestamp.setMonth(timestamp.getMonth() - monthsAgo);
      timestamp.setDate(1); // First of month
      
      // Check if there was a sale event in this month
      const saleEvent = saleEvents.find(e => e.month === timestamp.getMonth());
      
      if (saleEvent && Math.random() > 0.5) {
        // Sale event occurred
        const discountMultiplier = 1 - (saleEvent.discount / 100);
        const salePrice = Math.round(basePrice * discountMultiplier);
        
        saleHistory.push({
          product_id: product._id,
          price: salePrice,
          timestamp,
          event_name: saleEvent.name,
          sale_percentage: saleEvent.discount,
          sale_duration_days: 3 + Math.floor(Math.random() * 5), // 3-7 days
        });
      } else {
        // Regular price with minor fluctuations
        const fluctuation = 0.95 + (Math.random() * 0.1); // ±5%
        const regularPrice = Math.round(basePrice * fluctuation);
        
        saleHistory.push({
          product_id: product._id,
          price: regularPrice,
          timestamp,
        });
      }
      
      // Add mid-month price check
      const midMonthTimestamp = new Date(timestamp);
      midMonthTimestamp.setDate(15);
      
      const midMonthFluctuation = 0.97 + (Math.random() * 0.06); // ±3%
      const midMonthPrice = Math.round(basePrice * midMonthFluctuation);
      
      saleHistory.push({
        product_id: product._id,
        price: midMonthPrice,
        timestamp: midMonthTimestamp,
      });
    }
  });

  return saleHistory;
};

const seedSaleHistory = async (products) => {
  try {
    logger.info('🌱 Seeding sale history...');

    // Clear existing sale history
    await SaleHistory.deleteMany({});

    // Generate and insert sale history
    const saleHistory = generateSaleHistory(products);
    const createdSaleHistory = await SaleHistory.insertMany(saleHistory);

    logger.info(`✅ Successfully seeded ${createdSaleHistory.length} sale history records`);
    return createdSaleHistory;
  } catch (error) {
    logger.error('Error seeding sale history:', error);
    throw error;
  }
};

module.exports = { seedSaleHistory };
