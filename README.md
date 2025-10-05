# ShopWise Backend API

[![Node.js Version](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen)](https://nodejs.org/)

> REST API backend for ShopWise AI - An intelligent shopping assistant platform for the Pakistani e-commerce market.

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [API Documentation](#api-documentation)
- [Development](#development)
- [Testing](#testing)
- [Deployment](#deployment)
- [Contributing](#contributing)

## 🎯 Overview

ShopWise Backend is a Node.js/Express REST API that powers the ShopWise AI shopping assistant. It provides endpoints for product management, price comparison, user authentication, price alerts, and integration with machine learning services for price prediction and review sentiment analysis.

## ✨ Features

- **User Authentication & Authorization**: JWT-based authentication with role-based access control
- **Product Management**: CRUD operations for products, listings, and variants
- **Price Tracking**: Historical price data tracking and comparison across platforms
- **Price Alerts**: Configurable price drop notifications via email/SMS
- **Search & Filters**: Advanced product search with category, price, and brand filtering
- **Review Management**: Product review aggregation and sentiment analysis
- **Seller Trust Scoring**: Algorithm-based seller reputation scoring
- **Multi-language Support**: English and Urdu language support
- **Caching**: Redis-based caching for improved performance
- **Rate Limiting**: Protection against API abuse
- **Comprehensive Logging**: Winston-based structured logging

## 🛠️ Tech Stack

- **Runtime**: Node.js 18 LTS
- **Framework**: Express.js 4.18+
- **Database**: MongoDB with Mongoose ODM
- **Cache**: Redis
- **Authentication**: JWT (JSON Web Tokens)
- **Validation**: Joi
- **Testing**: Jest + Supertest
- **Logging**: Winston
- **Documentation**: Swagger/OpenAPI
- **Queue**: Bull (for background jobs)

## 🚀 Getting Started

### Prerequisites

- Node.js >= 18.0.0
- MongoDB >= 5.0
- Redis >= 6.0
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/shopwise-backend.git
   cd shopwise-backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` with your configuration:
   ```env
   NODE_ENV=development
   PORT=3000
   
   # Database
   MONGODB_URI=mongodb://localhost:27017/shopwise
   REDIS_URL=redis://localhost:6379
   
   # JWT
   JWT_SECRET=your-super-secret-jwt-key
   JWT_REFRESH_SECRET=your-refresh-secret-key
   JWT_EXPIRE=24h
   JWT_REFRESH_EXPIRE=7d
   
   # Services
   ML_API_URL=http://localhost:5000
   EMAIL_SERVICE=sendgrid
   EMAIL_API_KEY=your-sendgrid-api-key
   ```

4. **Start MongoDB and Redis**
   ```bash
   # Using Docker Compose (recommended)
   docker-compose up -d
   
   # Or start manually
   mongod
   redis-server
   ```

5. **Run database seeders (optional)**
   ```bash
   npm run seed
   ```

6. **Start the development server**
   ```bash
   npm run dev
   ```

   The server will start at `http://localhost:3000`

## 📁 Project Structure

```
src/
├── api/
│   ├── routes/          # API routes
│   ├── controllers/     # Request handlers
│   ├── middlewares/     # Express middlewares
│   └── validations/     # Joi validation schemas
├── services/            # Business logic
├── repositories/        # Data access layer
├── models/             # Mongoose models
├── utils/              # Utility functions
├── config/             # Configuration files
├── errors/             # Custom error classes
├── jobs/               # Background jobs
├── events/             # Event handlers
└── docs/               # API documentation
```

For detailed structure, see [FOLDER_STRUCTURE.md](FOLDER_STRUCTURE.md)

## 📚 API Documentation

### Base URL
- Development: `http://localhost:3000/api/v1`
- Production: `https://api.shopwise.ai/api/v1`

### Interactive Documentation

Once the server is running, visit:
- Swagger UI: `http://localhost:3000/api-docs`

### Main Endpoints

#### Authentication
```
POST   /api/v1/auth/register      - Register new user
POST   /api/v1/auth/login         - Login user
POST   /api/v1/auth/refresh       - Refresh access token
POST   /api/v1/auth/forgot        - Request password reset
POST   /api/v1/auth/reset         - Reset password
```

#### Products
```
GET    /api/v1/products           - List products (with filters)
GET    /api/v1/products/:id       - Get product details
POST   /api/v1/products           - Create product (admin)
PUT    /api/v1/products/:id       - Update product (admin)
DELETE /api/v1/products/:id       - Delete product (admin)
```

#### Price Comparison
```
GET    /api/v1/comparison/:id     - Compare prices across platforms
GET    /api/v1/history/:id        - Get price history
GET    /api/v1/predictions/:id    - Get price predictions
```

#### Alerts
```
GET    /api/v1/alerts             - Get user's alerts
POST   /api/v1/alerts             - Create price alert
PUT    /api/v1/alerts/:id         - Update alert
DELETE /api/v1/alerts/:id         - Delete alert
```

For complete API specification, see [API_ENDPOINTS.md](docs/API_ENDPOINTS.md)

## 💻 Development

### Available Scripts

```bash
# Start development server with hot reload
npm run dev

# Start production server
npm start

# Run tests
npm test

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode
npm run test:watch

# Lint code
npm run lint

# Format code
npm run format

# Generate API documentation
npm run docs

# Seed database
npm run seed

# Create admin user
npm run create-admin
```

### Code Style

This project uses ESLint and Prettier for code formatting. Configuration:
- ESLint: `.eslintrc.js`
- Prettier: `.prettierrc`

Run formatting:
```bash
npm run format
```

### Best Practices

Please read [BEST_PRACTICES.md](BEST_PRACTICES.md) for:
- Code organization guidelines
- API design principles
- Database patterns
- Security best practices
- Error handling strategies
- Testing conventions

### GitHub Copilot Instructions

This project includes GitHub Copilot instructions in `.github/copilot-instructions.md` to help with:
- Code generation that follows project patterns
- Consistent naming conventions
- Proper error handling
- Security considerations
- Documentation standards

## 🧪 Testing

### Running Tests

```bash
# Run all tests
npm test

# Run with coverage report
npm run test:coverage

# Run specific test file
npm test -- user.service.test.js

# Run in watch mode
npm run test:watch
```

### Test Structure

```
tests/
├── unit/              # Unit tests for services, utilities
├── integration/       # API endpoint integration tests
├── fixtures/          # Test data
└── helpers/           # Test helper functions
```

### Writing Tests

Example unit test:
```javascript
describe('UserService', () => {
  it('should create a new user', async () => {
    const userData = { name: 'Test', email: 'test@test.com', password: 'Pass123!' };
    const user = await userService.createUser(userData);
    expect(user).toHaveProperty('_id');
    expect(user.email).toBe(userData.email);
  });
});
```

## 🚢 Deployment

### Using Docker

1. **Build the image**
   ```bash
   docker build -t shopwise-backend .
   ```

2. **Run the container**
   ```bash
   docker run -p 3000:3000 --env-file .env shopwise-backend
   ```

### Using Docker Compose

```bash
docker-compose up -d
```

### Environment Variables

Ensure all required environment variables are set:
- `NODE_ENV`: production
- `MONGODB_URI`: MongoDB connection string
- `REDIS_URL`: Redis connection string
- `JWT_SECRET`: Secure random string
- All service API keys

### Health Check

```
GET /api/v1/health
```

Response:
```json
{
  "status": "ok",
  "timestamp": "2024-10-04T12:00:00.000Z",
  "uptime": 3600,
  "services": {
    "database": "connected",
    "redis": "connected"
  }
}
```

## 🤝 Contributing

We welcome contributions! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'feat: add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Commit Message Convention

Follow [Conventional Commits](https://www.conventionalcommits.org/):
- `feat:` New feature
- `fix:` Bug fix
- `docs:` Documentation changes
- `refactor:` Code refactoring
- `test:` Adding tests
- `chore:` Maintenance tasks

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👥 Team

- **Your Name** - Lead Developer
- **Team Member 2** - Backend Developer

## 📞 Support

For support and questions:
- Email: support@shopwise.ai
- Documentation: https://docs.shopwise.ai
- Issues: https://github.com/yourusername/shopwise-backend/issues

## 🙏 Acknowledgments

- Express.js community
- Mongoose ODM
- Bull queue system
- All contributors and supporters

---

**Made with ❤️ for the Pakistani e-commerce community**
