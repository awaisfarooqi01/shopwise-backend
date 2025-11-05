# 🚀 ShopWise Backend - Quick Start Guide

## Step-by-Step Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Setup Environment Variables
```bash
# Copy the example environment file
cp .env.example .env
```

Then edit `.env` and configure:
- **MongoDB URI** (local or Atlas)
- **JWT secrets** (change defaults!)
- **Email/SMS credentials** (optional)

### 3. Start MongoDB

**Option A: Local MongoDB**
```bash
# Windows
net start MongoDB

# Linux/Mac
sudo systemctl start mongod
```

**Option B: MongoDB Atlas**
- Create free cluster at [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas)
- Whitelist your IP address
- Get connection string and update `.env`

### 4. Seed the Database
```bash
npm run seed
```

This creates:
- ✅ 5 E-commerce platforms
- ✅ 50+ Categories
- ✅ 5 Test users
- ✅ 10+ Sample products
- ✅ 100+ Reviews
- ✅ Historical price data

**Test Credentials:**
```
Email: admin@shopwise.pk
Password: Admin@123
```

### 5. Start Development Server
```bash
npm run dev
```

Server will start on `http://localhost:5000`

### 6. Verify Setup

Visit: `http://localhost:5000/api/v1/health` (create this endpoint)

You should see:
```json
{
  "success": true,
  "message": "ShopWise API is running",
  "timestamp": "2024-11-03T..."
}
```

## 📁 Project Structure

```
shopwise-backend/
├── src/
│   ├── models/              ✅ CREATED - Mongoose schemas
│   ├── database/
│   │   └── seeders/         ✅ CREATED - Database seeders
│   ├── config/              ✅ EXISTS - Configuration
│   ├── utils/               ✅ EXISTS - Utilities
│   └── api/
│       ├── routes/          🔜 NEXT - API routes
│       ├── controllers/     🔜 NEXT - Request handlers
│       ├── services/        🔜 NEXT - Business logic
│       ├── repositories/    🔜 NEXT - Data access
│       ├── middlewares/     🔜 NEXT - Auth, validation
│       └── validations/     🔜 NEXT - Input validation
├── scripts/                 ✅ CREATED - DB scripts
└── docs/                    ✅ UPDATED - Documentation
```

## 🎯 Next Steps

### Phase 1: Core API (NEXT)
1. **Authentication System**
   - User registration
   - Login/logout
   - JWT token management
   - Password reset

2. **Product APIs**
   - Search products
   - Get product details
   - Price comparison
   - Filter by category/brand

3. **User Features**
   - User profile
   - Search history
   - Preferences

### Phase 2: Advanced Features
1. **Review System**
   - Add reviews
   - Sentiment analysis integration
   - Review filtering

2. **Alert System**
   - Price drop alerts
   - Stock alerts
   - Notification delivery

3. **Analytics**
   - Popular products
   - Price trends
   - User insights

### Phase 3: Integration
1. **Web Scraping**
   - Platform scrapers
   - Product data extraction
   - Price tracking

2. **ML Integration**
   - Sentiment analysis API
   - Price prediction
   - Product recommendations

## 📝 Available NPM Scripts

```bash
npm run dev          # Start development server with nodemon
npm start            # Start production server
npm run seed         # Seed database with sample data
npm run create-admin # Create admin user (interactive)
npm test             # Run tests
npm run lint         # Check code style
npm run lint:fix     # Fix code style issues
```

## 🐛 Troubleshooting

### Database Connection Failed
```bash
# Check MongoDB is running
mongosh
# or
mongo
```

### Port Already in Use
```bash
# Change PORT in .env file
PORT=5001
```

### Module Not Found
```bash
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

## 📚 Useful Commands

```bash
# View database
mongosh
use shopwise
show collections
db.products.find().pretty()

# Clear database
npm run seed -- --clear

# View logs
tail -f logs/error.log
tail -f logs/combined.log

# Create admin user
npm run create-admin
```

## 🎓 Learning Resources

- [Express.js Guide](https://expressjs.com/en/guide/routing.html)
- [Mongoose Docs](https://mongoosejs.com/docs/guide.html)
- [JWT Authentication](https://jwt.io/introduction)
- [RESTful API Design](https://restfulapi.net/)

---

**Ready to build APIs?** Start with authentication endpoints! 🚀
