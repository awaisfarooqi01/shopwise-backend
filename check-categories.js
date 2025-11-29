const mongoose = require('mongoose');

mongoose.connect('mongodb://localhost:27017/shopwise').then(async () => {
  const Category = require('./src/models/category.model.js');
  
  const parents = await Category.find({ parent_id: null, is_active: true });
  
  console.log('\n=== CATEGORY STRUCTURE ===\n');
  
  for (const parent of parents) {
    console.log(`📁 ${parent.name} (ID: ${parent._id})`);
    
    const children = await Category.find({ parent_id: parent._id, is_active: true });
    for (const child of children) {
      console.log(`   ↳ ${child.name} (ID: ${child._id})`);
    }
    console.log('');
  }
  
  process.exit(0);
});
