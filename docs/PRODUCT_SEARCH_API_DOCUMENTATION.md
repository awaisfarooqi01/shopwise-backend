# Product Search API Documentation

> **Version:** 1.0.0
> **Last Updated:** December 6, 2024
> **Base URL:** `http://localhost:5000/api/v1`

## Overview

The Product Search API allows you to search for products with text queries, apply filters, sort results, and paginate through the data. This endpoint is designed for the Pakistani e-commerce market with prices in PKR.

---

## Endpoint

```
GET /api/v1/products/search
```

---

## Authentication

This endpoint is **public** and does not require authentication.

---

## Query Parameters

### Search Query (Required)

| Parameter | Type   | Required | Description       | Example                                       |
| --------- | ------ | -------- | ----------------- | --------------------------------------------- |
| `q`     | string | ✅ Yes   | Search text query | `laptop`, `iphone 15`, `samsung galaxy` |

### Filters (Optional)

| Parameter        | Type   | Description                             | Example Values                                |
| ---------------- | ------ | --------------------------------------- | --------------------------------------------- |
| `category`     | string | Category ID (ObjectId) or category name | `electronics`, `507f1f77bcf86cd799439011` |
| `brand`        | string | Brand name (case-insensitive)           | `Samsung`, `Apple`, `Dell`              |
| `brand_id`     | string | Brand ID (ObjectId)                     | `507f1f77bcf86cd799439011`                  |
| `platform`     | string | Platform/Store name                     | `Daraz`, `AliExpress`, `PakStyle`       |
| `min_price`    | number | Minimum price in PKR                    | `1000`, `50000`                           |
| `max_price`    | number | Maximum price in PKR                    | `50000`, `200000`                         |
| `availability` | string | Stock availability status               | `in_stock`, `out_of_stock`, `limited`   |
| `condition`    | string | Product condition                       | `new`, `used`, `refurbished`            |
| `rating_min`   | number | Minimum average rating (1-5)            | `3`, `4`, `4.5`                         |

### Sorting Options

| Parameter   | Type   | Default       | Description      |
| ----------- | ------ | ------------- | ---------------- |
| `sort_by` | string | `relevance` | Field to sort by |
| `order`   | string | `desc`      | Sort order       |

#### Supported `sort_by` Values

| Value          | Description                              | DB Field Used      |
| -------------- | ---------------------------------------- | ------------------ |
| `relevance`  | Sort by search relevance score (default) | Text search score  |
| `price`      | Sort by product price                    | `price`            |
| `rating`     | Sort by average rating                   | `average_rating`   |
| `average_rating` | Alias for rating                      | `average_rating`   |
| `createdAt`  | Sort by date added                       | `createdAt`        |
| `newest`     | Alias for `createdAt`                    | `createdAt`        |
| `discount`   | Sort by discount/sale percentage         | `sale_percentage`  |
| `popularity` | Sort by popularity (review count)        | `review_count`     |

#### Supported `order` Values

| Value    | Description              |
| -------- | ------------------------ |
| `asc`  | Ascending (Low to High)  |
| `desc` | Descending (High to Low) |

### Pagination

| Parameter | Type   | Default | Description              |
| --------- | ------ | ------- | ------------------------ |
| `page`  | number | `1`   | Page number              |
| `limit` | number | `20`  | Items per page (max: 50) |

---

## Example Requests

### 1. Basic Search

```http
GET /api/v1/products/search?q=laptop
```

### 2. Search with Price Filter

```http
GET /api/v1/products/search?q=laptop&min_price=50000&max_price=150000
```

### 3. Price: Low to High

```http
GET /api/v1/products/search?q=laptop&sort_by=price&order=asc
```

### 4. Price: High to Low

```http
GET /api/v1/products/search?q=laptop&sort_by=price&order=desc
```

### 5. Filter by Platform & Category

```http
GET /api/v1/products/search?q=mobile&platform=Daraz&category=smartphones
```

### 6. Filter by Brand & Rating

```http
GET /api/v1/products/search?q=phone&brand=Samsung&rating_min=4
```

### 7. Filter by Availability & Condition

```http
GET /api/v1/products/search?q=laptop&availability=in_stock&condition=new
```

### 8. Full Example with All Filters

```http
GET /api/v1/products/search?q=iphone&category=smartphones&brand=Apple&platform=Daraz&min_price=100000&max_price=300000&availability=in_stock&condition=new&rating_min=4&sort_by=price&order=asc&page=1&limit=20
```

---

## Response Format

### Success Response (200 OK)

```json
{
  "success": true,
  "message": "Search completed successfully",
  "data": {
    "query": "laptop",
    "resultsCount": 150,
    "products": [
      {
        "_id": "507f1f77bcf86cd799439011",
        "name": "Dell Inspiron 15 Laptop",
        "description": "15.6 inch FHD display, Intel Core i5...",
        "price": 85000,
        "original_price": 95000,
        "discount_percentage": 10,
        "currency": "PKR",
        "brand": "Dell",
        "brand_id": "507f1f77bcf86cd799439012",
        "category_id": {
          "_id": "507f1f77bcf86cd799439013",
          "name": "Laptops"
        },
        "platform_id": {
          "_id": "507f1f77bcf86cd799439014",
          "name": "Daraz",
          "logo": "https://example.com/daraz-logo.png"
        },
        "platform_name": "Daraz",
        "availability": "in_stock",
        "condition": "new",
        "average_rating": 4.5,
        "review_count": 120,
        "images": [
          "https://example.com/image1.jpg",
          "https://example.com/image2.jpg"
        ],
        "product_url": "https://daraz.pk/product/123",
        "createdAt": "2024-12-01T10:00:00.000Z",
        "updatedAt": "2024-12-05T15:30:00.000Z"
      }
    ],
    "pagination": {
      "currentPage": 1,
      "totalPages": 8,
      "totalItems": 150,
      "itemsPerPage": 20,
      "hasNext": true,
      "hasPrev": false
    },
    "suggestions": [
      "laptop bag",
      "laptop stand",
      "laptop cooling pad"
    ]
  }
}
```

### Error Responses

#### Missing Search Query (400 Bad Request)

```json
{
  "success": false,
  "message": "Search query is required",
  "error": {
    "code": "MISSING_REQUIRED_FIELD",
    "type": "ValidationError"
  }
}
```

#### Server Error (500 Internal Server Error)

```json
{
  "success": false,
  "message": "Error searching products",
  "error": {
    "code": "DATABASE_ERROR",
    "type": "DatabaseError"
  }
}
```

---

## Frontend Implementation Guide

### Sort Options for UI Dropdown

```javascript
const SORT_OPTIONS = [
  { label: 'Relevance', value: 'relevance', order: 'desc' },
  { label: 'Price: Low to High', value: 'price', order: 'asc' },
  { label: 'Price: High to Low', value: 'price', order: 'desc' },
  { label: 'Newest First', value: 'createdAt', order: 'desc' },
  { label: 'Oldest First', value: 'createdAt', order: 'asc' },
  { label: 'Rating: High to Low', value: 'rating', order: 'desc' },
  { label: 'Rating: Low to High', value: 'rating', order: 'asc' },
  { label: 'Biggest Discount', value: 'discount', order: 'desc' },
  { label: 'Most Popular', value: 'popularity', order: 'desc' },
];
```

### Availability Options

```javascript
const AVAILABILITY_OPTIONS = [
  { label: 'All', value: '' },
  { label: 'In Stock', value: 'in_stock' },
  { label: 'Out of Stock', value: 'out_of_stock' },
  { label: 'Limited Stock', value: 'limited' },
];
```

### Condition Options

```javascript
const CONDITION_OPTIONS = [
  { label: 'All', value: '' },
  { label: 'New', value: 'new' },
  { label: 'Used', value: 'used' },
  { label: 'Refurbished', value: 'refurbished' },
];
```

### Rating Options

```javascript
const RATING_OPTIONS = [
  { label: 'All Ratings', value: '' },
  { label: '4★ & above', value: '4' },
  { label: '3★ & above', value: '3' },
  { label: '2★ & above', value: '2' },
  { label: '1★ & above', value: '1' },
];
```

### Example React/Next.js Implementation

```javascript
/**
 * Search products with filters
 * @param {Object} params - Search parameters
 * @returns {Promise<Object>} Search results
 */
const searchProducts = async (params) => {
  const queryParams = new URLSearchParams();
  
  // Required: Search query
  if (params.query) {
    queryParams.append('q', params.query);
  }
  
  // Filters (only add if value exists)
  if (params.category) queryParams.append('category', params.category);
  if (params.brand) queryParams.append('brand', params.brand);
  if (params.brandId) queryParams.append('brand_id', params.brandId);
  if (params.platform) queryParams.append('platform', params.platform);
  if (params.minPrice) queryParams.append('min_price', params.minPrice);
  if (params.maxPrice) queryParams.append('max_price', params.maxPrice);
  if (params.availability) queryParams.append('availability', params.availability);
  if (params.condition) queryParams.append('condition', params.condition);
  if (params.ratingMin) queryParams.append('rating_min', params.ratingMin);
  
  // Sorting
  queryParams.append('sort_by', params.sortBy || 'relevance');
  queryParams.append('order', params.order || 'desc');
  
  // Pagination
  queryParams.append('page', params.page || 1);
  queryParams.append('limit', params.limit || 20);

  const response = await fetch(
    `${API_BASE_URL}/api/v1/products/search?${queryParams.toString()}`
  );
  
  if (!response.ok) {
    throw new Error('Search failed');
  }
  
  return response.json();
};

// Usage Example
const handleSearch = async () => {
  try {
    const results = await searchProducts({
      query: 'laptop',
      minPrice: 50000,
      maxPrice: 150000,
      availability: 'in_stock',
      condition: 'new',
      sortBy: 'price',
      order: 'asc',
      page: 1,
      limit: 20,
    });
  
    console.log('Search Results:', results.data.products);
    console.log('Total Items:', results.data.pagination.totalItems);
  } catch (error) {
    console.error('Search Error:', error);
  }
};
```

### TypeScript Interface

```typescript
// Request Parameters
interface SearchParams {
  query: string;
  category?: string;
  brand?: string;
  brandId?: string;
  platform?: string;
  minPrice?: number;
  maxPrice?: number;
  availability?: 'in_stock' | 'out_of_stock' | 'limited';
  condition?: 'new' | 'used' | 'refurbished';
  ratingMin?: number;
  sortBy?: 'relevance' | 'price' | 'rating' | 'createdAt' | 'newest' | 'discount' | 'popularity';
  order?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

// Response Types
interface Product {
  _id: string;
  name: string;
  description: string;
  price: number;
  original_price: number;
  discount_percentage: number;
  currency: string;
  brand: string;
  brand_id: string;
  category_id: {
    _id: string;
    name: string;
  };
  platform_id: {
    _id: string;
    name: string;
    logo: string;
  };
  platform_name: string;
  availability: string;
  condition: string;
  average_rating: number;
  review_count: number;
  images: string[];
  product_url: string;
  createdAt: string;
  updatedAt: string;
}

interface Pagination {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
  hasNext: boolean;
  hasPrev: boolean;
}

interface SearchResponse {
  success: boolean;
  message: string;
  data: {
    query: string;
    resultsCount: number;
    products: Product[];
    pagination: Pagination;
    suggestions: string[];
  };
}
```

---

## Notes

- All prices are in **PKR (Pakistani Rupees)**
- Search is **case-insensitive**
- Empty filter values are ignored
- Maximum recommended `limit` is **50** for performance
- `rating_min` accepts values from **1 to 5**
- The API uses MongoDB text search for relevance scoring
- Results are cached for **15 minutes** for better performance

---

## Related Endpoints

| Endpoint                                        | Description                   |
| ----------------------------------------------- | ----------------------------- |
| `GET /api/v1/products`                        | Get all products with filters |
| `GET /api/v1/products/:id`                    | Get product by ID             |
| `GET /api/v1/products/filters`                | Get available filter options  |
| `GET /api/v1/products/brands`                 | Get all brands                |
| `GET /api/v1/products/featured`               | Get featured products         |
| `GET /api/v1/products/trending`               | Get trending products         |
| `GET /api/v1/products/deals`                  | Get best deals                |
| `GET /api/v1/categories/:categoryId/products` | Get products by category      |

---

## Changelog

### Version 1.0.0 (December 6, 2024)

- Added full filter support: `platform`, `availability`, `condition`, `rating_min`
- Added `order` parameter for ascending/descending sort
- Added support for multiple sort options: `relevance`, `price`, `rating`, `createdAt`, `discount`, `popularity`
- Updated documentation with frontend implementation examples
