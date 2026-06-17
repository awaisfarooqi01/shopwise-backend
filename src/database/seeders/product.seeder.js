/**
 * Product Seeder
 * Seeds sample products from Pakistani e-commerce platforms
 */

const Product = require('../../models/product.model');
const { logger } = require('../../utils/logger');

/**
 * Generate products based on platforms and categories
 */
const generateProducts = (platforms, categories, brands = []) => {
  const products = [];

  const getBrandIdByName = (brandName) => {
    if (!brandName || !brands) return null;
    const cleanName = brandName.toLowerCase().trim();
    const found = brands.find(b => 
      b.name.toLowerCase().trim() === cleanName || 
      b.aliases.some(alias => alias.toLowerCase().trim() === cleanName)
    );
    return found ? found._id : null;
  };
  
  // Mobile phones (Electronics)
  const electronicsCategory = categories.find(c => c.name === 'Electronics');
  const mobilesSubcategory = categories.find(c => c.name === 'Mobile Phones');
  
  const mobileProducts = [
    {
      name: 'Samsung Galaxy S23 Ultra 12GB 256GB',
      brand: 'Samsung',
      price: 349999,
      description: 'Premium flagship smartphone with S Pen, 200MP camera, and Snapdragon 8 Gen 2',
      specifications: new Map([
        ['RAM', '12GB'],
        ['Storage', '256GB'],
        ['Display', '6.8" Dynamic AMOLED 2X'],
        ['Camera', '200MP + 12MP + 10MP + 10MP'],
        ['Battery', '5000mAh'],
        ['Processor', 'Snapdragon 8 Gen 2'],
      ]),
      media: {
        images: [
          { url: 'https://example.com/s23-1.jpg', type: 'main', alt_text: 'Samsung S23 Ultra Front' },
          { url: 'https://example.com/s23-2.jpg', type: 'gallery', alt_text: 'Samsung S23 Ultra Back' },
        ],
      },
      average_rating: 4.7,
      review_count: 234,
      positive_percent: 89,
      availability: 'in_stock',
      condition: 'new',
      shipping_cost: 0,
      delivery_time: '2-3 days',
    },
    {
      name: 'iPhone 15 Pro Max 256GB PTA Approved',
      brand: 'Apple',
      price: 489999,
      description: 'Latest iPhone with A17 Pro chip, titanium design, and advanced camera system',
      specifications: new Map([
        ['Storage', '256GB'],
        ['Display', '6.7" Super Retina XDR'],
        ['Camera', '48MP + 12MP + 12MP'],
        ['Chip', 'A17 Pro'],
        ['Battery', 'All-day battery'],
      ]),
      media: {
        images: [
          { url: 'https://example.com/iphone15-1.jpg', type: 'main', alt_text: 'iPhone 15 Pro Max' },
        ],
      },
      average_rating: 4.9,
      review_count: 567,
      positive_percent: 95,
      availability: 'in_stock',
      condition: 'new',
      shipping_cost: 0,
      delivery_time: '1-2 days',
    },
    {
      name: 'Xiaomi Redmi Note 13 Pro 8GB 256GB',
      brand: 'Xiaomi',
      price: 64999,
      description: 'Budget flagship with 200MP camera and 120W fast charging',
      specifications: new Map([
        ['RAM', '8GB'],
        ['Storage', '256GB'],
        ['Display', '6.67" AMOLED'],
        ['Camera', '200MP + 8MP + 2MP'],
        ['Battery', '5000mAh'],
        ['Charging', '120W'],
      ]),
      media: {
        images: [
          { url: 'https://example.com/redmi-1.jpg', type: 'main', alt_text: 'Redmi Note 13 Pro' },
        ],
      },
      average_rating: 4.5,
      review_count: 892,
      positive_percent: 87,
      availability: 'in_stock',
      condition: 'new',
      sale_percentage: 15,
      sale_price: 55249,
      shipping_cost: 150,
      delivery_time: '3-5 days',
    },
  ];

  // Add platform and category info to mobile products
  mobileProducts.forEach((product, index) => {
    const platform = platforms[index % platforms.length];
    products.push({
      ...product,
      platform_id: platform._id,
      platform_name: platform.name,
      brand_id: getBrandIdByName(product.brand),
      category_id: electronicsCategory._id,
      category_name: electronicsCategory.name,
      subcategory_id: mobilesSubcategory._id,
      subcategory_name: mobilesSubcategory.name,
      original_url: `${platform.base_url}/product/${index + 1}`,
      currency: 'PKR',
    });
  });

  // Laptops
  const laptopsSubcategory = categories.find(c => c.name === 'Laptops');
  
  const laptopProducts = [
    {
      name: 'HP Pavilion 15 Core i7 12th Gen 16GB 512GB SSD',
      brand: 'HP',
      price: 189999,
      description: 'Powerful laptop for work and entertainment',
      specifications: new Map([
        ['Processor', 'Intel Core i7 12th Gen'],
        ['RAM', '16GB DDR4'],
        ['Storage', '512GB NVMe SSD'],
        ['Display', '15.6" FHD'],
        ['Graphics', 'Intel Iris Xe'],
      ]),
      media: {
        images: [
          { url: 'https://example.com/hp-1.jpg', type: 'main', alt_text: 'HP Pavilion 15' },
        ],
      },
      average_rating: 4.4,
      review_count: 145,
      positive_percent: 84,
      availability: 'in_stock',
      condition: 'new',
      shipping_cost: 0,
      delivery_time: '2-4 days',
    },
    {
      name: 'Dell Inspiron 14 Ryzen 5 8GB 256GB SSD',
      brand: 'Dell',
      price: 124999,
      description: 'Reliable everyday laptop with AMD Ryzen processor',
      specifications: new Map([
        ['Processor', 'AMD Ryzen 5 5500U'],
        ['RAM', '8GB DDR4'],
        ['Storage', '256GB SSD'],
        ['Display', '14" FHD'],
      ]),
      media: {
        images: [
          { url: 'https://example.com/dell-1.jpg', type: 'main', alt_text: 'Dell Inspiron 14' },
        ],
      },
      average_rating: 4.3,
      review_count: 98,
      positive_percent: 82,
      availability: 'in_stock',
      condition: 'new',
      sale_percentage: 10,
      sale_price: 112499,
      shipping_cost: 200,
      delivery_time: '3-5 days',
    },
  ];

  laptopProducts.forEach((product, index) => {
    const platform = platforms[index % platforms.length];
    products.push({
      ...product,
      platform_id: platform._id,
      platform_name: platform.name,
      brand_id: getBrandIdByName(product.brand),
      category_id: electronicsCategory._id,
      category_name: electronicsCategory.name,
      subcategory_id: laptopsSubcategory._id,
      subcategory_name: laptopsSubcategory.name,
      original_url: `${platform.base_url}/product/${products.length + 1}`,
      currency: 'PKR',
    });
  });

  // Fashion products
  const fashionCategory = categories.find(c => c.name === 'Fashion');
  const mensClothingSubcategory = categories.find(c => c.name === "Men's Clothing");
  
  const fashionProducts = [
    {
      name: 'Khaadi Men\'s Kurta Shalwar Kameez',
      brand: 'Khaadi',
      price: 8999,
      description: 'Premium cotton kurta for formal occasions',
      variants: new Map([
        ['Size', ['S', 'M', 'L', 'XL', 'XXL']],
        ['Color', ['White', 'Black', 'Blue', 'Beige']],
      ]),
      media: {
        images: [
          { url: 'https://example.com/khaadi-1.jpg', type: 'main', alt_text: 'Khaadi Kurta' },
        ],
      },
      average_rating: 4.6,
      review_count: 234,
      positive_percent: 91,
      availability: 'in_stock',
      condition: 'new',
      shipping_cost: 250,
      delivery_time: '4-6 days',
    },
  ];

  fashionProducts.forEach((product, index) => {
    const platform = platforms[index % platforms.length];
    products.push({
      ...product,
      platform_id: platform._id,
      platform_name: platform.name,
      brand_id: getBrandIdByName(product.brand),
      category_id: fashionCategory._id,
      category_name: fashionCategory.name,
      subcategory_id: mensClothingSubcategory._id,
      subcategory_name: mensClothingSubcategory.name,
      original_url: `${platform.base_url}/product/${products.length + 1}`,
      currency: 'PKR',
    });
  });

  return products;
};

const seedProducts = async (platforms, categories, brands) => {
  try {
    logger.info('🌱 Seeding products...');

    // Clear existing products
    await Product.deleteMany({});

    // Generate and insert products
    const products = generateProducts(platforms, categories, brands);
    const createdProducts = await Product.insertMany(products);

    logger.info(`✅ Successfully seeded ${createdProducts.length} products`);

    // Count products per brand and update Brand documents in the database
    const brandCounts = {};
    for (const p of createdProducts) {
      if (p.brand_id) {
        const idStr = p.brand_id.toString();
        brandCounts[idStr] = (brandCounts[idStr] || 0) + 1;
      }
    }

    const Brand = require('../../models/brand.model');
    for (const [brandId, count] of Object.entries(brandCounts)) {
      await Brand.findByIdAndUpdate(brandId, { $set: { product_count: count } });
      logger.info(`   Updated brand product count for ${brandId} to ${count}`);
    }

    return createdProducts;
  } catch (error) {
    logger.error('Error seeding products:', error);
    throw error;
  }
};

module.exports = { seedProducts };
