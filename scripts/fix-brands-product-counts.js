const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const { connectDatabase } = require('../src/config/database');
const Brand = require('../src/models/brand.model');
const Product = require('../src/models/product.model');

async function run() {
  await connectDatabase();
  console.log('Resolving brand IDs and product counts...');

  const brands = await Brand.find({});
  const products = await Product.find({});

  console.log(`Found ${products.length} total products in database.`);
  console.log(`Found ${brands.length} total brands in database.`);

  let updatedCount = 0;
  for (const product of products) {
    if (product.brand) {
      const cleanName = product.brand.toLowerCase().trim();
      const found = brands.find(b => 
        b.name.toLowerCase().trim() === cleanName || 
        b.aliases.some(alias => alias.toLowerCase().trim() === cleanName)
      );
      if (found) {
        // Only save if brand_id is missing or incorrect
        if (!product.brand_id || product.brand_id.toString() !== found._id.toString()) {
          product.brand_id = found._id;
          await product.save();
          updatedCount++;
        }
      }
    }
  }
  console.log(`Updated brand_id on ${updatedCount} products.`);

  // Recalculate brand product counts
  console.log('Recalculating product counts for all brands...');
  for (const brand of brands) {
    const count = await Product.countDocuments({ brand_id: brand._id });
    brand.product_count = count;
    await brand.save();
    console.log(`   Brand "${brand.name}": product_count = ${count}`);
  }

  await mongoose.connection.close();
  console.log('Database connection closed.');
}

run().catch(console.error);
