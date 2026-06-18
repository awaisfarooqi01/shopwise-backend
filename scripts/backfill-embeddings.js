/**
 * Backfill Vector Embeddings Script
 * Computes vector embeddings for existing products using Xenova all-MiniLM-L6-v2 model.
 * Automatically runs sequentially and only updates products missing vectors.
 * 
 * Usage:
 *   node scripts/backfill-embeddings.js           # Backfill all missing products
 *   node scripts/backfill-embeddings.js --limit 5  # Backfill a test batch of 5 products
 *   node scripts/backfill-embeddings.js --force   # Force re-embed all products
 */

const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

// Register models
require('../src/models/index.js');
const Product = mongoose.model('Product');
const { generateEmbedding, buildProductSearchText } = require('../src/utils/embeddings');

const uri = process.env.MONGODB_URI;

// Parse args
const args = process.argv.slice(2);
const limitArg = args.indexOf('--limit');
const limitVal = limitArg !== -1 ? parseInt(args[limitArg + 1], 10) : null;
const forceMode = args.includes('--force');

async function backfill() {
  if (!uri) {
    console.error("MONGODB_URI is not defined in .env!");
    process.exit(1);
  }

  console.log("Connecting to MongoDB Atlas...");
  await mongoose.connect(uri);
  console.log("Connected successfully.");

  // Build query
  const query = forceMode ? {} : { vector_embeddings: { $exists: false } };
  
  console.log("Counting matching products in database...");
  const totalCount = await Product.countDocuments(query);
  console.log(`Found ${totalCount} products needing vector embeddings.`);

  if (totalCount === 0) {
    console.log("All products already have vector embeddings. Nothing to do!");
    await mongoose.disconnect();
    return;
  }

  // Set processing limit
  const processLimit = limitVal ? Math.min(limitVal, totalCount) : totalCount;
  console.log(`Starting backfill process for ${processLimit} products...`);

  const cursor = Product.find(query).limit(processLimit).cursor();
  let successCount = 0;
  let errorCount = 0;
  const startTime = Date.now();

  let doc = await cursor.next();
  while (doc) {
    const searchText = buildProductSearchText(doc);
    
    if (!searchText) {
      console.warn(`[SKIP] Product ${doc._id} has empty name/brand/category. Skipping.`);
      doc = await cursor.next();
      continue;
    }

    try {
      // Generate embedding vector
      const vector = await generateEmbedding(searchText);
      
      if (vector && vector.length === 384) {
        // Save to database
        await Product.findByIdAndUpdate(doc._id, { vector_embeddings: vector });
        successCount++;
        
        if (successCount % 100 === 0 || successCount === processLimit) {
          const elapsed = (Date.now() - startTime) / 1000;
          const rate = (successCount / elapsed).toFixed(2);
          const eta = rate > 0 ? ((processLimit - successCount) / rate).toFixed(0) : 0;
          console.log(`[PROGRESS] Processed ${successCount}/${processLimit} | Rate: ${rate} doc/s | ETA: ${eta}s`);
        }
      } else {
        throw new Error(`Embedding vector generated has wrong dimension size: ${vector ? vector.length : 0}`);
      }
    } catch (error) {
      console.error(`[ERROR] Failed to generate embedding for product ${doc._id}:`, error.message);
      errorCount++;
    }

    doc = await cursor.next();
  }

  const duration = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log('\n' + '='.repeat(50));
  console.log("BACKFILL COMPLETION SUMMARY");
  console.log('='.repeat(50));
  console.log(`Total Target: ${processLimit}`);
  console.log(`Successful:   ${successCount}`);
  console.log(`Failed:       ${errorCount}`);
  console.log(`Duration:     ${duration} seconds`);
  console.log('='.repeat(50) + '\n');

  await mongoose.disconnect();
  console.log("Disconnected from MongoDB.");
}

backfill().catch(async (err) => {
  console.error("Fatal error during backfill execution:", err);
  await mongoose.disconnect();
});
