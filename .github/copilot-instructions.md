# GitHub Copilot Instructions for ShopWise Backend

## Project Overview
ShopWise AI Backend is a Node.js/Express REST API service for a shopping assistant platform targeting the Pakistani e-commerce market. The backend handles user authentication, product management, price comparison, ML model integration, and notification services.

## Technology Stack
- **Runtime**: Node.js 18 LTS
- **Framework**: Express.js 4.18+
- **Database**: MongoDB with Mongoose ODM
- **Cache**: Redis
- **Authentication**: JWT (JSON Web Tokens)
- **Validation**: Joi
- **Documentation**: Swagger/OpenAPI

## Architecture Patterns
- **Microservices Architecture**: Modular service-based design
- **Layered Architecture**: Clear separation of concerns (routes → controllers → services → repositories)
- **Repository Pattern**: Data access abstraction
- **Dependency Injection**: Service dependencies managed explicitly
- **Event-Driven**: Use event emitters for decoupled communication

## Code Style Guidelines

### General Principles
- Use **ES6+ syntax** with async/await for asynchronous operations
- Follow **SOLID principles**
- Write **self-documenting code** with meaningful variable and function names
- Prefer **composition over inheritance**
- Keep functions **small and focused** (single responsibility)

### Naming Conventions
- **Files**: Use kebab-case (e.g., `user-service.js`, `auth-controller.js`)
- **Variables/Functions**: Use camelCase (e.g., `getUserById`, `productList`)
- **Classes**: Use PascalCase (e.g., `ProductService`, `UserRepository`)
- **Constants**: Use UPPER_SNAKE_CASE (e.g., `MAX_LOGIN_ATTEMPTS`, `JWT_SECRET`)
- **Private methods**: Prefix with underscore (e.g., `_validateInput`)

### File Structure Standards
```javascript
// Standard module structure:
// 1. Imports (external first, then internal)
// 2. Constants
// 3. Class/Function definitions
// 4. Exports

const express = require('express');
const { validateRequest } = require('../middlewares');

const MAX_ITEMS = 100;

class ExampleController {
  // Implementation
}

module.exports = ExampleController;
```

### API Response Format
Always use consistent response format:
```javascript
// Success Response
{
  "success": true,
  "message": "Operation completed successfully",
  "data": { /* actual data */ },
  "pagination": { /* if applicable */ }
}

// Error Response (UNIFIED FORMAT)
{
  "success": false,
  "message": "Human-readable error message",
  "error": {
    "code": "ERROR_CODE",
    "type": "ErrorType"
  }
}

// Error Response with Validation Details
{
  "success": false,
  "message": "Validation failed",
  "error": {
    "code": "VALIDATION_ERROR",
    "type": "ValidationError",
    "details": {
      "email": "Email is required",
      "password": "Password must be at least 8 characters"
    }
  }
}
```

### Error Handling
- Use **custom error classes** with error codes from `constants/error-codes.js`
- Implement **centralized error handler** middleware
- Always **log errors** with context
- Return **appropriate HTTP status codes**
- Never expose **sensitive information** in error messages
- **ALL errors MUST include error code and type** for consistency

```javascript
// Example error handling with error codes
const { AuthenticationError } = require('../errors');
const { ERROR_CODES } = require('../constants/error-codes');

// In service
if (!user) {
  throw new AuthenticationError(
    'Invalid credentials', 
    ERROR_CODES.INVALID_CREDENTIALS
  );
}

// Validation error with details
if (validationFails) {
  throw new ValidationError('Validation failed', {
    email: 'Email is required',
    password: 'Password must be at least 8 characters'
  });
}

// In controller
try {
  const result = await this.productService.getProduct(id);
  return res.status(200).json({
    success: true,
    data: result
  });
} catch (error) {
  next(error); // Pass to error middleware
}
```

### Validation
- Validate **all user inputs** using Joi schemas
- Define schemas in separate `validations/` folder
- Validate at **controller level** before business logic

### Database Patterns
- Use **Mongoose models** for MongoDB operations
- Define models in `models/` directory
- Use **repositories** for data access logic
- Always use **projections** to limit returned fields
- Implement **soft deletes** where appropriate
- Use **indexes** for frequently queried fields

```javascript
// Model Example
const productSchema = new Schema({
  name: { type: String, required: true, index: true },
  price: { type: Number, required: true },
  isActive: { type: Boolean, default: true },
  deletedAt: { type: Date, default: null }
}, { timestamps: true });

// Repository Example
class ProductRepository {
  async findById(id) {
    return Product.findById(id).where({ deletedAt: null });
  }
}
```

### Security Best Practices
- **Never commit** sensitive data (API keys, secrets)
- Use **environment variables** for configuration
- Implement **rate limiting** on all public endpoints
- Validate and **sanitize all inputs**
- Use **helmet** for security headers
- Implement **CORS** properly
- Hash passwords with **bcrypt** (minimum 10 rounds)
- Implement **JWT token expiration** and refresh tokens

### Performance Optimization
- Use **Redis caching** for frequently accessed data
- Implement **pagination** for list endpoints
- Use **select/projection** to minimize data transfer
- Implement **database connection pooling**
- Use **async/await** properly to avoid blocking

### Testing Conventions
- Write **unit tests** for services and utilities
- Write **integration tests** for API endpoints
- Use **descriptive test names**: `should return user when valid ID is provided`
- Mock external dependencies
- Aim for **80%+ code coverage**

### Error Codes
- Always use error codes from `src/constants/error-codes.js`
- Error codes follow format: `CATEGORY_SPECIFIC_ERROR`
- Categories: VALIDATION, AUTH, RESOURCE, DATABASE, EXTERNAL, SYSTEM
- Include error code in all thrown errors
- Use specific codes for better error tracking and i18n support

**Common Error Codes:**
```javascript
// Authentication
ERROR_CODES.INVALID_CREDENTIALS
ERROR_CODES.TOKEN_EXPIRED
ERROR_CODES.ACCOUNT_SUSPENDED

// Validation
ERROR_CODES.VALIDATION_ERROR
ERROR_CODES.INVALID_EMAIL

// Resources
ERROR_CODES.USER_NOT_FOUND
ERROR_CODES.PRODUCT_NOT_FOUND

// Conflicts
ERROR_CODES.EMAIL_ALREADY_EXISTS
ERROR_CODES.DUPLICATE_ENTRY
```

See `docs/ERROR_HANDLING_GUIDE.md` for complete error code reference.

### Documentation
- Add **JSDoc comments** for all public functions and classes
- Document **API endpoints** using Swagger/OpenAPI annotations
- Include **usage examples** in complex functions
- Document **assumptions and constraints**

```javascript
/**
 * Retrieves a product by ID with price history
 * @param {string} productId - MongoDB ObjectId of the product
 * @param {Object} options - Optional parameters
 * @param {number} options.historyDays - Number of days of price history (default: 30)
 * @returns {Promise<Object>} Product object with price history
 * @throws {NotFoundError} When product doesn't exist
 */
async getProductWithHistory(productId, options = {}) {
  // Implementation
}
```

### Async/Await Patterns
- Always use **try-catch** with async functions
- Prefer **async/await** over promises
- Use **Promise.all()** for parallel operations
- Avoid **nested async calls** when possible

### Environment-Specific Code
- Use **environment variables** for all configurations
- Support multiple environments: development, staging, production
- Never hardcode environment-specific values

## Project-Specific Guidelines

### Authentication & Authorization
- Use JWT with **access and refresh tokens**
- Implement middleware: `authenticate`, `authorize(['admin', 'user'])`
- Store tokens in **httpOnly cookies** or Authorization headers
- Implement **token blacklisting** for logout

### Price Comparison Logic
- Always fetch **real-time prices** before comparisons
- Cache comparison results for **15 minutes**
- Include **seller trust scores** in comparisons
- Handle **missing or unavailable** products gracefully

### Multi-language Support
- Support **English and Urdu**
- Store translations in separate files
- Use language codes: `en`, `ur`
- Default to English if translation missing

### Pakistan-Specific Considerations
- Currency always in **PKR (Pakistani Rupees)**
- Support popular Pakistani e-commerce platforms
- Consider **internet connectivity issues** (implement retries)
- Format dates/times in local timezone (PKT)

## AI/ML Integration
- Call Python ML services via **REST API** or **message queue**
- Handle ML service **failures gracefully**
- Cache ML predictions for **24 hours**
- Implement **fallback logic** when ML unavailable

## Logging
- Use structured logging with **Winston**
- Log levels: error, warn, info, debug
- Include **request IDs** for tracing
- Log all errors with **stack traces**
- Never log **sensitive data** (passwords, tokens)

## Git Commit Guidelines
- Use **conventional commits**: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`
- Write **clear, descriptive messages**
- Keep commits **atomic and focused**

## Code Generation Preferences
When generating code, Copilot should:
1. Follow the layered architecture (routes → controllers → services → repositories)
2. Include proper error handling and validation
3. Add appropriate logging statements
4. Include JSDoc documentation
5. Use async/await pattern
6. Follow the project's naming conventions
7. Consider security implications
8. Add TODO comments for incomplete implementations
9. Generate corresponding test files when creating new features
10. Use environment variables for configuration

## Examples to Follow

### Controller Pattern
```javascript
const { ProductService } = require('../services');
const { successResponse, errorResponse } = require('../utils/response');
const logger = require('../utils/logger');

class ProductController {
  constructor() {
    this.productService = new ProductService();
  }

  async getProduct(req, res, next) {
    try {
      const { id } = req.params;
      const product = await this.productService.getProductById(id);
      
      logger.info(`Product retrieved successfully: ${id}`);
      return successResponse(res, product, 'Product retrieved successfully');
    } catch (error) {
      logger.error(`Error retrieving product: ${error.message}`, { error });
      next(error);
    }
  }
}

module.exports = new ProductController();
```

### Service Pattern
```javascript
const { ProductRepository } = require('../repositories');
const { NotFoundError } = require('../errors');
const cacheService = require('./cache-service');

class ProductService {
  constructor() {
    this.productRepository = new ProductRepository();
  }

  async getProductById(id) {
    // Check cache first
    const cached = await cacheService.get(`product:${id}`);
    if (cached) return cached;

    const product = await this.productRepository.findById(id);
    if (!product) {
      throw new NotFoundError('Product not found');
    }

    // Cache for 15 minutes
    await cacheService.set(`product:${id}`, product, 900);
    return product;
  }
}

module.exports = ProductService;
```

## Don't Do This
- ❌ Don't use synchronous operations (e.g., `fs.readFileSync`)
- ❌ Don't commit console.log statements (use logger)
- ❌ Don't use `var` (use `const` or `let`)
- ❌ Don't ignore errors or use empty catch blocks
- ❌ Don't hardcode values that should be configurable
- ❌ Don't expose internal error details to clients
- ❌ Don't perform business logic in routes or controllers
- ❌ Don't access database directly from controllers

## Always Remember
✅ Validate inputs
✅ Handle errors properly
✅ Log important operations
✅ Write self-documenting code
✅ Think about security
✅ Consider performance
✅ Write tests
✅ Document complex logic
