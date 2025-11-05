/**
 * Platform Seeder
 * Seeds popular Pakistani e-commerce platforms
 */

const Platform = require('../../models/platform.model');
const { logger } = require('../../utils/logger');

const platforms = [
  {
    name: 'Daraz',
    domain: 'daraz.pk',
    base_url: 'https://www.daraz.pk',
    logo_url: 'https://img.lazcdn.com/g/tps/imgextra/i3/O1CN01ajf8Fs1GKJQdXBBTA_!!6000000000606-2-tps-240-240.png',
    scraping_config: {
      selectors: new Map([
        ['product_name', '.pdp-mod-product-badge-title'],
        ['price', '.pdp-price'],
        ['image', '.gallery-preview-panel__image'],
        ['rating', '.score-average'],
      ]),
      rate_limit: 60,
    },
    is_active: true,
  },
  {
    name: 'PriceOye',
    domain: 'priceoye.pk',
    base_url: 'https://priceoye.pk',
    logo_url: 'https://priceoye.pk/images/logo.svg',
    scraping_config: {
      selectors: new Map([
        ['product_name', '.product-name'],
        ['price', '.price-box'],
        ['image', '.product-image'],
        ['specs', '.specifications'],
      ]),
      rate_limit: 50,
    },
    is_active: true,
  },
  {
    name: 'Goto',
    domain: 'goto.com.pk',
    base_url: 'https://www.goto.com.pk',
    logo_url: 'https://www.goto.com.pk/assets/images/logo.png',
    scraping_config: {
      selectors: new Map([
        ['product_name', '.product-title'],
        ['price', '.product-price'],
        ['image', '.product-image'],
      ]),
      rate_limit: 40,
    },
    is_active: true,
  },
  {
    name: 'Homeshopping',
    domain: 'homeshopping.pk',
    base_url: 'https://homeshopping.pk',
    logo_url: 'https://homeshopping.pk/logo.png',
    scraping_config: {
      selectors: new Map([
        ['product_name', 'h1.product-title'],
        ['price', '.price'],
      ]),
      rate_limit: 30,
    },
    is_active: true,
  },
  {
    name: 'Telemart',
    domain: 'telemart.pk',
    base_url: 'https://www.telemart.pk',
    logo_url: 'https://www.telemart.pk/images/logo.svg',
    scraping_config: {
      selectors: new Map([
        ['product_name', '.product-name'],
        ['price', '.price-new'],
      ]),
      rate_limit: 45,
    },
    is_active: true,
  },
];

const seedPlatforms = async () => {
  try {
    logger.info('🌱 Seeding platforms...');

    // Clear existing platforms
    await Platform.deleteMany({});

    // Insert platforms
    const createdPlatforms = await Platform.insertMany(platforms);

    logger.info(`✅ Successfully seeded ${createdPlatforms.length} platforms`);
    return createdPlatforms;
  } catch (error) {
    logger.error('Error seeding platforms:', error);
    throw error;
  }
};

module.exports = { seedPlatforms, platforms };
