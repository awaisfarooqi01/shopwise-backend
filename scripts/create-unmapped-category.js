/**
 * Create "Unmapped Products" parent category
 * This category will hold all auto-created subcategories from scrapers
 * when no manual CategoryMapping exists
 */

require('dotenv').config();
const mongoose = require('mongoose');
const Category = require('../src/models/category.model');

async function createUnmappedCategory() {
  try {
    console.log('🔧 Creating "Unmapped Products" category...\n');
    
    // Connect to database
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');
      // Check if already exists and DELETE IT
    const existing = await Category.findOne({ 
      name: 'Unmapped Products',
      level: 0 
    });
    
    if (existing) {
      console.log('⚠️  "Unmapped Products" category already exists!');
      console.log(`🗑️  Deleting existing category: ${existing._id}`);
      
      // Delete all subcategories under it
      const deletedSubs = await Category.deleteMany({ 
        parent_category_id: existing._id 
      });
      console.log(`🗑️  Deleted ${deletedSubs.deletedCount} subcategories`);
      
      // Delete the parent category
      await Category.deleteOne({ _id: existing._id });
      console.log('✅ Deleted existing "Unmapped Products" category\n');
    }
    
    // Create new category
    const unmappedCategory = await Category.create({
      name: 'Unmapped Products',
      parent_category_id: null,
      level: 0,
      path: [],
      icon: '❓',
      description: 'Products awaiting category mapping review. Auto-created by scraper when no manual mapping exists.',
      is_active: true,
      metadata: {
        auto_created: true,
        purpose: 'Temporary holding category for unmapped products',
        admin_action_required: true
      }
    });
    
    console.log('✅ Successfully created "Unmapped Products" category!');
    console.log(`\n📋 Category Details:`);
    console.log(`   ID: ${unmappedCategory._id}`);
    console.log(`   Name: ${unmappedCategory.name}`);
    console.log(`   Level: ${unmappedCategory.level}`);
    console.log(`   Icon: ${unmappedCategory.icon}`);
    
    console.log(`\n🔧 Next Step: Add this to your scraper .env file:`);
    console.log(`   UNMAPPED_CATEGORY_ID=${unmappedCategory._id}`);
    
    console.log(`\n💡 Usage:`);
    console.log(`   - Scraper will auto-create subcategories under this parent`);
    console.log(`   - Admin can review and remap products later`);
    console.log(`   - Products remain filterable even when unmapped`);
    
    return unmappedCategory;
    
  } catch (error) {
    console.error('❌ Error:', error);
    throw error;
  } finally {
    await mongoose.connection.close();
    console.log('\n👋 Database connection closed');
  }
}

// Run script
createUnmappedCategory()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
