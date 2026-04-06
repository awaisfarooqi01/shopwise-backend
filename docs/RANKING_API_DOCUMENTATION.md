# ShopWise Ranking API (MCDM/TOPSIS)

This document is for frontend integration (Next.js) with the ranking endpoint.

Backend base URL (local): `http://localhost:5000`

## Endpoint
- Method: `POST`
- URL: `/api/v1/ranking/search`
- Full URL (local): `http://localhost:5000/api/v1/ranking/search`

## What This API Does
- Performs text search on products.
- Applies filters (existing backend filters + ranking-specific additions).
- Applies sorting before ranking.
- Limits candidates to max 200.
- Builds decision matrix from `computed_scores`.
- Computes missing criteria on the fly if absent.
- Resolves weights (`default`, `custom`, `critic`).
- Applies TOPSIS and returns ranked results with explanations.
- Returns frontend metadata (platform list) and pagination summary.

## Request Body

```json
{
  "query": "laptop",
  "filters": {
    "priceMin": 50000,
    "priceMax": 200000,
    "ratingMin": 3.5,
    "ratingMax": 5,
    "reviewCountMin": 10,
    "platformIds": ["67f0f2caebf34a31bc6518b2"],
    "availability": "in_stock",

    "category": "laptops",
    "brand": "hp",
    "brandId": "67f0f2caebf34a31bc6518af",
    "platform": "daraz",
    "minPrice": 50000,
    "maxPrice": 200000,
    "condition": "new"
  },
  "sorting": {
    "field": "relevance",
    "order": "desc"
  },
  "weights": {
    "totalCost": 0.4,
    "qualityIndex": 0.3,
    "trust": 0.2,
    "convenience": 0.1
  },
  "weightMethod": "default",
  "limit": 20
}
```

## Request Field Reference

### Required
- `query: string`

### Optional
- `filters: object`
- `sorting: { field: string, order: "asc" | "desc" }`
- `weightMethod: "default" | "custom" | "critic"` (default: `default`)
- `weights` (required when `weightMethod=custom`)
- `limit: number` (default `150`, max `200`)

### Supported sorting fields
- `relevance`
- `price`
- `rating`, `average_rating`
- `reviewCount`, `review_count`
- `name`
- `createdAt`, `newest`
- `discount`
- `popularity`
- `totalCost`
- `qualityIndex`
- `trust`
- `convenience`

### Filters notes
- New fields supported: `priceMin`, `priceMax`, `ratingMax`, `reviewCountMin`, `platformIds`.
- Existing fields still supported: `category`, `brand`, `brandId`, `platform`, `minPrice`, `maxPrice`, `availability`, `condition`, `ratingMin`.
- Both `priceMin/priceMax` and `minPrice/maxPrice` are accepted.

## Weight Methods

### `default`
Uses:
```json
{
  "totalCost": 0.4,
  "qualityIndex": 0.3,
  "trust": 0.2,
  "convenience": 0.1
}
```

### `custom`
Uses frontend-provided weights and normalizes them to sum to 1.

### `critic`
Computes objective CRITIC weights from the candidate matrix.

## Criteria Used

- `totalCost = (sale_price || price) + (shipping_cost || 0)`
- `qualityIndex = (average_rating / 5) * 0.5 + (log(review_count + 1) / 10) * 0.2 + (positive_percent / 100) * 0.3`
- `trust = min(review_count / 100, 1) * 0.4 + (condition === "new" ? 1 : 0.6) * 0.2 + (positive_percent / 100) * 0.2 + platformTrustScore * 0.2`
- `convenience = (1 / deliveryDays) * 0.6 + (availability in-stock ? 1 : 0.5) * 0.4`

## Success Response (Actual Shape)

```json
{
  "success": true,
  "message": "Products ranked successfully",
  "data": {
    "products": [
      {
        "id": "67f1b9f4a1234f8c77f00011",
        "name": "HP 15s Laptop",
        "score": 0.7421,
        "rank": 1,
        "computed_scores": {
          "totalCost": 195000,
          "qualityIndex": 0.712,
          "trust": 0.58,
          "convenience": 0.43
        },
        "valueScore": 0.00000365,
        "confidence": 0.73,
        "explanation": [
          "Cheaper than average",
          "High quality",
          "High trust",
          "Convenience: average"
        ],
        "platform_id": "67f0f2caebf34a31bc6518b2",
        "platform_name": "Daraz",
        "price": 189999,
        "sale_price": 185000,
        "average_rating": 4.3,
        "review_count": 73,
        "availability": "in_stock",
        "condition": "new"
      }
    ]
  },
  "meta": {
    "platforms": [
      {
        "id": "67f0f2caebf34a31bc6518b2",
        "name": "Daraz"
      }
    ],
    "query": "laptop",
    "sorting": {
      "field": "relevance",
      "order": "desc"
    },
    "filters": {
      "priceMin": 50000,
      "priceMax": 200000,
      "minPrice": 50000,
      "maxPrice": 200000
    },
    "limit": 20,
    "total": 20,
    "weightMethod": "default",
    "weights": {
      "totalCost": 0.4,
      "qualityIndex": 0.3,
      "trust": 0.2,
      "convenience": 0.1
    },
    "criteria": ["totalCost", "qualityIndex", "trust", "convenience"]
  },
  "pagination": {
    "limit": 20,
    "total": 20
  }
}
```

## Error Response

### Validation error example (`limit > 200`)

```json
{
  "success": false,
  "message": "Validation failed",
  "error": {
    "code": "VALIDATION_ERROR",
    "type": "ValidationError",
    "details": {
      "body.limit": "\"body.limit\" must be less than or equal to 200"
    }
  }
}
```

## Frontend Next.js Integration

## 1) Environment
Create `frontend/.env.local`:

```bash
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000
```

## 2) API call example

```ts
const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL;

export async function rankProducts(payload: any) {
  const safeLimit = Math.min(Number(payload?.limit || 150), 200);

  const res = await fetch(`${API_BASE}/api/v1/ranking/search`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json",
    },
    body: JSON.stringify({ ...payload, limit: safeLimit }),
  });

  const json = await res.json();

  if (!res.ok || json?.success === false) {
    throw new Error(json?.message || "Ranking request failed");
  }

  return json;
}
```

## 3) UI mapping
- Product list source: `response.data.products`
- Rank badge: `product.rank`
- Score badge: `product.score`
- Why this ranked: `product.explanation[]`
- Platform filter options source: `response.meta.platforms`
- Pagination info source: `response.pagination`

## Recommended Frontend Validation
- Always clamp `limit` to `<= 200` before sending.
- When `weightMethod=custom`, ensure at least one weight value > 0.
- If users pass slider values in percentages, convert to decimals or let backend normalize.

## QA Scenarios
1. Default weights request returns products sorted by score desc.
2. Custom weights request returns normalized weights in `meta.weights`.
3. CRITIC request returns computed objective weights.
4. Sorting request changes candidate order before ranking.
5. `limit > 200` returns 400 validation error.
6. Missing `query` returns 400 validation error.
7. Filters + platformIds narrow result set correctly.
