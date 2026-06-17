const mongoose = require('mongoose');
require('dotenv').config();

const uri = process.env.MONGODB_URI;

async function main() {
  if (!uri) {
    console.error("MONGODB_URI is not defined in backend .env file!");
    process.exit(1);
  }
  
  console.log("Connecting to cloud MongoDB...");
  await mongoose.connect(uri);
  console.log("Connected.");
  
  const Review = mongoose.model('Review', new mongoose.Schema({}, { strict: false }), 'reviews');
  const Product = mongoose.model('Product', new mongoose.Schema({}, { strict: false }), 'products');

  const products = await Product.find({ review_count: { $gt: 0 } }).limit(5).lean();
  console.log(`Found ${products.length} products with review_count > 0:`);
  for (const p of products) {
    const totalReviewsInDb = await Review.countDocuments({ product_id: p._id });
    console.log(`- Product: ${p.name} (${p._id})`);
    console.log(`  review_count (metadata): ${p.review_count}`);
    console.log(`  reviews count (db actual): ${totalReviewsInDb}`);
    
    const samples = await Review.find({ product_id: p._id }).limit(3).lean();
    console.log(`  Sample reviews:`);
    samples.forEach(s => {
      console.log(`    * ${s.reviewer_name}: [${s.rating}★] "${s.text ? s.text.substring(0, 50) + '...' : '(no text)'}"`);
    });
  }

  await mongoose.disconnect();
  console.log("Disconnected.");
}

main().catch(console.error);
