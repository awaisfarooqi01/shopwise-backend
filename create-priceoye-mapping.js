/**
 * Create CategoryMapping for PriceOye's "Mobiles" category
 * Maps: PriceOye "Mobiles" → Our "Mobile Phones" (subcategory of Electronics)
 */
const mongoose = require('mongoose');

async function createMapping() {
  await mongoose.connect('mongodb://localhost:27017/shopwise');
  
  const Category = require('./src/models/category.model.js');
  const CategoryMapping = require('./src/models/category-mapping.model.js');
  const Platform = require('./src/models/platform.model.js');
  
  console.log('\n🔍 Step 1: Finding Platform...');
  const platform = await Platform.findOne({ name: 'PriceOye' });
  if (!platform) {
    console.error('❌ PriceOye platform not found!');
    process.exit(1);
  }
  console.log(`✅ Found Platform: ${platform.name} (ID: ${platform._id})`);
  
  console.log('\n🔍 Step 2: Finding Categories...');
  const electronics = await Category.findOne({ name: 'Electronics', parent_category_id: null });
  const mobilePhones = await Category.findOne({ name: 'Mobile Phones', parent_category_id: electronics._id });
  
  if (!electronics || !mobilePhones) {
    console.error('❌ Categories not found!');
    process.exit(1);
  }
  
  console.log(`✅ Parent Category: ${electronics.name} (ID: ${electronics._id})`);
  console.log(`✅ Subcategory: ${mobilePhones.name} (ID: ${mobilePhones._id})`);
  
  console.log('\n🔍 Step 3: Checking for existing mapping...');
  const existing = await CategoryMapping.findOne({
    platform_id: platform._id,
    platform_category: 'Mobiles'
  });
  
  if (existing) {
    console.log('⚠️  Mapping already exists!');
    console.log('   Platform Category:', existing.platform_category);
    console.log('   Our Category:', existing.our_category_id);
    console.log('   Our Subcategory:', existing.our_subcategory_id);
    console.log('   Confidence:', existing.confidence);
    console.log('   Type:', existing.mapping_type);
    process.exit(0);
  }
  
  console.log('\n✨ Step 4: Creating new mapping...');
  const mapping = await CategoryMapping.create({
    platform_id: platform._id,
    platform_category: 'Mobiles',
    platform_category_path: 'Mobiles',
    our_category_id: electronics._id,
    our_subcategory_id: mobilePhones._id,
    mapping_type: 'manual',
    confidence: 1.0,
    is_verified: true,
    usage_count: 0,
    notes: 'Maps PriceOye "Mobiles" category to our "Mobile Phones" subcategory under Electronics'
  });
  
  console.log('✅ Mapping created successfully!');
  console.log('\n📋 MAPPING DETAILS:');
  console.log('   Platform:', platform.name);
  console.log('   Platform Category:', mapping.platform_category);
  console.log('   Our Parent Category:', electronics.name, `(${electronics._id})`);
  console.log('   Our Subcategory:', mobilePhones.name, `(${mobilePhones._id})`);
  console.log('   Confidence:', mapping.confidence);
  console.log('   Verified:', mapping.is_verified);
  console.log('   Type:', mapping.mapping_type);
  
  console.log('\n✅ Done! The scraper should now correctly map "Mobiles" products.');
  
  process.exit(0);
}

createMapping().catch(err => {
  console.error('❌ Error:', err);
  process.exit(1);
});
