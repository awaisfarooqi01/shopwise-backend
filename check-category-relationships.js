const mongoose = require('mongoose');

mongoose.connect('mongodb://localhost:27017/shopwise').then(async () => {
  const Category = require('./src/models/category.model.js');
  
  // Check a few categories to see their structure
  const mobilePhones = await Category.findOne({ name: 'Mobile Phones' });
  const electronics = await Category.findOne({ name: 'Electronics' });
  
  console.log('\n=== CATEGORY RELATIONSHIP CHECK ===\n');
  
  console.log('Mobile Phones:');
  console.log(JSON.stringify(mobilePhones, null, 2));
  
  console.log('\n\nElectronics:');
  console.log(JSON.stringify(electronics, null, 2));
  
  // Check if parent_id exists in any category
  const withParent = await Category.findOne({ parent_id: { $ne: null } });
  console.log('\n\nCategory with parent_id:', withParent ? 'YES' : 'NO');
  
  if (withParent) {
    console.log(JSON.stringify(withParent, null, 2));
  }
  
  process.exit(0);
});
