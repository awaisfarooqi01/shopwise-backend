/**
 * Brand Seeder
 * Seeds popular brands for Pakistani e-commerce platforms
 */

const Brand = require('../../models/brand.model');
const { logger } = require('../../utils/logger');

const brands = [
  // Mobile Phone Brands
  {
    name: 'Samsung',
    normalized_name: 'samsung',
    aliases: ['SAMSUNG', 'Samsung Official', 'Samsung Electronics', 'Samsung Galaxy'],
    country: 'South Korea',
    description: 'South Korean multinational electronics company',
    is_verified: true,
    popularity_score: 95,
  },
  {
    name: 'Apple',
    normalized_name: 'apple',
    aliases: ['APPLE', 'Apple Inc', 'Apple Official', 'iPhone'],
    country: 'USA',
    description: 'American technology company',
    is_verified: true,
    popularity_score: 98,
  },
  {
    name: 'Xiaomi',
    normalized_name: 'xiaomi',
    aliases: ['XIAOMI', 'Xiaomi Official', 'MI', 'Redmi', 'POCO'],
    country: 'China',
    description: 'Chinese electronics company',
    is_verified: true,
    popularity_score: 90,
  },
  {
    name: 'Vivo',
    normalized_name: 'vivo',
    aliases: ['VIVO', 'Vivo Official'],
    country: 'China',
    description: 'Chinese technology company',
    is_verified: true,
    popularity_score: 75,
  },
  {
    name: 'Oppo',
    normalized_name: 'oppo',
    aliases: ['OPPO', 'Oppo Official'],
    country: 'China',
    description: 'Chinese consumer electronics company',
    is_verified: true,
    popularity_score: 78,
  },
  {
    name: 'Realme',
    normalized_name: 'realme',
    aliases: ['REALME', 'Realme Official'],
    country: 'China',
    description: 'Chinese smartphone manufacturer',
    is_verified: true,
    popularity_score: 72,
  },
  {
    name: 'OnePlus',
    normalized_name: 'oneplus',
    aliases: ['ONEPLUS', 'OnePlus Official', 'One Plus'],
    country: 'China',
    description: 'Chinese smartphone manufacturer',
    is_verified: true,
    popularity_score: 80,
  },
  {
    name: 'Infinix',
    normalized_name: 'infinix',
    aliases: ['INFINIX', 'Infinix Official'],
    country: 'Hong Kong',
    description: 'Smartphone brand of Transsion Holdings',
    is_verified: true,
    popularity_score: 65,
  },
  {
    name: 'Tecno',
    normalized_name: 'tecno',
    aliases: ['TECNO', 'Tecno Official'],
    country: 'Hong Kong',
    description: 'Smartphone brand of Transsion Holdings',
    is_verified: true,
    popularity_score: 60,
  },
  {
    name: 'Nokia',
    normalized_name: 'nokia',
    aliases: ['NOKIA', 'Nokia Official', 'HMD Global'],
    country: 'Finland',
    description: 'Finnish telecommunications company',
    is_verified: true,
    popularity_score: 70,
  },
  {
    name: 'Huawei',
    normalized_name: 'huawei',
    aliases: ['HUAWEI', 'Huawei Official', 'Honor'],
    country: 'China',
    description: 'Chinese multinational technology company',
    is_verified: true,
    popularity_score: 68,
  },
  {
    name: 'Google',
    normalized_name: 'google',
    aliases: ['GOOGLE', 'Google Official', 'Pixel'],
    country: 'USA',
    description: 'American technology company',
    is_verified: true,
    popularity_score: 85,
  },
  {
    name: 'Motorola',
    normalized_name: 'motorola',
    aliases: ['MOTOROLA', 'Motorola Official', 'Moto'],
    country: 'USA',
    description: 'American telecommunications company',
    is_verified: true,
    popularity_score: 65,
  },

  // Laptop & Computer Brands
  {
    name: 'HP',
    normalized_name: 'hp',
    aliases: ['HP Official', 'Hewlett-Packard', 'Hewlett Packard'],
    country: 'USA',
    description: 'American multinational information technology company',
    is_verified: true,
    popularity_score: 88,
  },
  {
    name: 'Dell',
    normalized_name: 'dell',
    aliases: ['DELL', 'Dell Official', 'Dell Technologies'],
    country: 'USA',
    description: 'American technology company',
    is_verified: true,
    popularity_score: 90,
  },
  {
    name: 'Lenovo',
    normalized_name: 'lenovo',
    aliases: ['LENOVO', 'Lenovo Official'],
    country: 'China',
    description: 'Chinese multinational technology company',
    is_verified: true,
    popularity_score: 87,
  },
  {
    name: 'Asus',
    normalized_name: 'asus',
    aliases: ['ASUS', 'Asus Official', 'ROG', 'Republic of Gamers'],
    country: 'Taiwan',
    description: 'Taiwanese multinational computer company',
    is_verified: true,
    popularity_score: 85,
  },
  {
    name: 'Acer',
    normalized_name: 'acer',
    aliases: ['ACER', 'Acer Official', 'Predator'],
    country: 'Taiwan',
    description: 'Taiwanese multinational hardware company',
    is_verified: true,
    popularity_score: 75,
  },
  {
    name: 'MSI',
    normalized_name: 'msi',
    aliases: ['MSI Official', 'Micro-Star International'],
    country: 'Taiwan',
    description: 'Taiwanese multinational company',
    is_verified: true,
    popularity_score: 78,
  },
  {
    name: 'Microsoft',
    normalized_name: 'microsoft',
    aliases: ['MICROSOFT', 'Microsoft Official', 'Surface'],
    country: 'USA',
    description: 'American technology corporation',
    is_verified: true,
    popularity_score: 92,
  },

  // Fashion Brands (Pakistani & International)
  {
    name: 'Khaadi',
    normalized_name: 'khaadi',
    aliases: ['KHAADI', 'Khaadi Official'],
    country: 'Pakistan',
    description: 'Pakistani fashion brand',
    is_verified: true,
    popularity_score: 85,
  },
  {
    name: 'Gul Ahmed',
    normalized_name: 'gul ahmed',
    aliases: ['GUL AHMED', 'Gul Ahmed Official', 'GulAhmed'],
    country: 'Pakistan',
    description: 'Pakistani textile brand',
    is_verified: true,
    popularity_score: 82,
  },
  {
    name: 'Nishat Linen',
    normalized_name: 'nishat linen',
    aliases: ['NISHAT LINEN', 'Nishat', 'NL'],
    country: 'Pakistan',
    description: 'Pakistani fashion brand',
    is_verified: true,
    popularity_score: 80,
  },
  {
    name: 'Sapphire',
    normalized_name: 'sapphire',
    aliases: ['SAPPHIRE', 'Sapphire Official'],
    country: 'Pakistan',
    description: 'Pakistani fashion brand',
    is_verified: true,
    popularity_score: 78,
  },
  {
    name: 'J.',
    normalized_name: 'j.',
    aliases: ['J. Official', 'Junaid Jamshed', 'J.'],
    country: 'Pakistan',
    description: 'Pakistani fashion brand',
    is_verified: true,
    popularity_score: 76,
  },
  {
    name: 'Nike',
    normalized_name: 'nike',
    aliases: ['NIKE', 'Nike Official'],
    country: 'USA',
    description: 'American multinational sports company',
    is_verified: true,
    popularity_score: 95,
  },
  {
    name: 'Adidas',
    normalized_name: 'adidas',
    aliases: ['ADIDAS', 'Adidas Official'],
    country: 'Germany',
    description: 'German multinational sports company',
    is_verified: true,
    popularity_score: 93,
  },

  // Electronics & Appliances
  {
    name: 'Sony',
    normalized_name: 'sony',
    aliases: ['SONY', 'Sony Official'],
    country: 'Japan',
    description: 'Japanese multinational conglomerate',
    is_verified: true,
    popularity_score: 88,
  },
  {
    name: 'LG',
    normalized_name: 'lg',
    aliases: ['LG Official', 'LG Electronics'],
    country: 'South Korea',
    description: 'South Korean multinational electronics company',
    is_verified: true,
    popularity_score: 86,
  },
  {
    name: 'Panasonic',
    normalized_name: 'panasonic',
    aliases: ['PANASONIC', 'Panasonic Official'],
    country: 'Japan',
    description: 'Japanese multinational electronics corporation',
    is_verified: true,
    popularity_score: 82,
  },
  {
    name: 'Philips',
    normalized_name: 'philips',
    aliases: ['PHILIPS', 'Philips Official'],
    country: 'Netherlands',
    description: 'Dutch multinational conglomerate',
    is_verified: true,
    popularity_score: 80,
  },
  {
    name: 'Canon',
    normalized_name: 'canon',
    aliases: ['CANON', 'Canon Official'],
    country: 'Japan',
    description: 'Japanese multinational corporation',
    is_verified: true,
    popularity_score: 84,
  },
  {
    name: 'Nikon',
    normalized_name: 'nikon',
    aliases: ['NIKON', 'Nikon Official'],
    country: 'Japan',
    description: 'Japanese multinational corporation',
    is_verified: true,
    popularity_score: 82,
  },

  // Local Pakistani Brands
  {
    name: 'Waves',
    normalized_name: 'waves',
    aliases: ['WAVES', 'Waves Official'],
    country: 'Pakistan',
    description: 'Pakistani electronics brand',
    is_verified: true,
    popularity_score: 55,
  },
  {
    name: 'Orient',
    normalized_name: 'orient',
    aliases: ['ORIENT', 'Orient Official'],
    country: 'Pakistan',
    description: 'Pakistani home appliances brand',
    is_verified: true,
    popularity_score: 60,
  },
  {
    name: 'Haier',
    normalized_name: 'haier',
    aliases: ['HAIER', 'Haier Official'],
    country: 'China',
    description: 'Chinese home appliances company',
    is_verified: true,
    popularity_score: 70,
  },
];

async function seedBrands() {
  try {
    logger.info('🌱 Seeding brands...');

    // Clear existing brands (optional)
    // await Brand.deleteMany({});

    // Insert brands
    const insertedBrands = await Brand.insertMany(brands);

    logger.info(`✅ Successfully seeded ${insertedBrands.length} brands`);
    return insertedBrands;
  } catch (error) {
    logger.error('❌ Error seeding brands:', error);
    throw error;
  }
}

module.exports = { seedBrands, brands };
