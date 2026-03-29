# 🧮 ShopWise Ranking API (MCDM/TOPSIS) — Frontend Integration Guide (Next.js)

This document explains how to use ShopWise’s high-performance, deterministic, explainable **MCDM ranking engine** endpoint from a Next.js frontend.

> **Backend base URL (local/dev):** `http://localhost:5000`

---

## 1) Overview

### Endpoint
- **Method:** `POST`
- **Path:** `/api/v1/ranking/search`
- **Purpose:** Search products and rank them using **TOPSIS** over **precomputed criteria** stored in `products.computed_scores`.

### Key characteristics
- **Deterministic:** Same input → same output (given same database state)
- **High-performance:** Uses precomputed criteria; ranks **at most 200** items per request
- **Explainable:** Returns per-item explanation computed relative to **batch averages**

### Criteria used (decision matrix)
The ranking decision matrix is built from:
- `computed_scores.totalCost` (**cost** criterion; lower is better)
- `computed_scores.qualityIndex` (**benefit**; higher is better)
- `computed_scores.trust` (**benefit**; higher is better)
- `computed_scores.convenience` (**benefit**; higher is better)

### Weighting methods
The endpoint supports three weight methods:
- `default` — predefined stable weights
- `custom` — user-provided weights (server normalizes)
- `critic` — objective CRITIC weights computed from the batch matrix

### Hard limit
- `limit` must be **≤ 200**.
- If `limit > 200`, the API returns a **400 ValidationError**.

---

## 2) Request

### 2.1 Headers
| Header | Value |
|---|---|
| `Content-Type` | `application/json` |
| `Accept` | `application/json` |

### 2.2 Body schema

```json
{
  "query": "laptop",
  "filters": {},
  "limit": 20,
  "weightMethod": "default",
  "weights": {
    "totalCost": 0.4,
    "qualityIndex": 0.3,
    "trust": 0.2,
    "convenience": 0.1
  }
}
```

#### Fields
- `query` (**required**, string)
  - Search query string.

- `filters` (optional, object)
  - Filter object forwarded to the search layer.
  - Tip: only include keys selected by the user.

- `limit` (optional, number)
  - Number of products to rank.
  - Constraints: `1..200`.

- `weightMethod` (optional)
  - Allowed values: `"default" | "custom" | "critic"`.

- `weights` (optional, object)
  - Required when `weightMethod = "custom"`.
  - Supported keys:
    - `totalCost`
    - `qualityIndex`
    - `trust`
    - `convenience`

---

## 3) Example requests

### 3.1 Default weights
```json
{
  "query": "laptop",
  "limit": 20,
  "weightMethod": "default"
}
```

### 3.2 CRITIC weights
```json
{
  "query": "laptop",
  "limit": 20,
  "weightMethod": "critic"
}
```

### 3.3 Custom weights
```json
{
  "query": "laptop",
  "limit": 20,
  "weightMethod": "custom",
  "weights": {
    "totalCost": 0.6,
    "qualityIndex": 0.2,
    "trust": 0.1,
    "convenience": 0.1
  }
}
```

### 3.4 Filters example
```json
{
  "query": "laptop",
  "limit": 30,
  "weightMethod": "default",
  "filters": {
    "platform": "daraz",
    "minPrice": 50000,
    "maxPrice": 200000,
    "availability": "in_stock",
    "condition": "new"
  }
}
```

---

## 4) Response

> The API uses ShopWise’s unified response format.

### 4.1 Success response
```json
{
  "success": true,
  "message": "Ranking completed successfully",
  "data": {
    "items": [
      {
        "_id": "65f000000000000000000001",
        "title": "Example Product",
        "price": 189999,
        "computed_scores": {
          "totalCost": 195000,
          "qualityIndex": 72.1,
          "trust": 55.0,
          "convenience": 61.4,
          "lastComputedAt": "2026-03-28T10:10:00.000Z"
        },
        "mcdm": {
          "score": 0.7421,
          "weights": {
            "totalCost": 0.4,
            "qualityIndex": 0.3,
            "trust": 0.2,
            "convenience": 0.1
          },
          "explanation": {
            "summary": "Better than average on quality and convenience; slightly worse on total cost.",
            "tags": ["HIGH_QUALITY", "FAST_DELIVERY"],
            "comparisons": {
              "totalCost": { "value": 195000, "avg": 185000, "direction": "worse" },
              "qualityIndex": { "value": 72.1, "avg": 60.4, "direction": "better" },
              "trust": { "value": 55.0, "avg": 52.0, "direction": "better" },
              "convenience": { "value": 61.4, "avg": 58.2, "direction": "better" }
            }
          }
        }
      }
    ],
    "meta": {
      "query": "laptop",
      "limit": 20,
      "returned": 20,
      "weightMethod": "default",
      "weights": {
        "totalCost": 0.4,
        "qualityIndex": 0.3,
        "trust": 0.2,
        "convenience": 0.1
      },
      "criteria": ["totalCost", "qualityIndex", "trust", "convenience"]
    }
  }
}
```

### 4.2 Validation error response (example: `limit > 200`)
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

---

## 5) Next.js implementation guide

### 5.1 Environment variable
Create/Update `frontend/.env.local`:

```bash
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000
```

### 5.2 Client-side fetch (recommended)
**Important:** clamp `limit` on the client to avoid 400s.

Pseudo-code outline:
- Build payload from UI state
- `safeLimit = Math.min(limit, 200)`
- `fetch(`${API_BASE}/api/v1/ranking/search`, { method: 'POST', headers, body: JSON.stringify(payload) })`
- Read JSON
- If `success: false`, show error message with validation details

### 5.3 UX recommendations
- Provide ranking method selector: Default / CRITIC / Custom
- Custom: show 4 sliders; normalize in UI or let backend normalize
- Show `mcdm.score` and a compact “Why?” section using `mcdm.explanation.summary` and tags

---

## 6) Frontend QA checklist

✅ Default weights request returns `success: true` and sorted results.

✅ CRITIC request returns `success: true` and `meta.weights` differs from default.

✅ Custom weights request returns `success: true` and weights are normalized.

✅ `limit > 200` returns `400` with `VALIDATION_ERROR`.

✅ Missing `query` returns `VALIDATION_ERROR`.

---

## 7) Troubleshooting

### 7.1 Getting `VALIDATION_ERROR` for limit
- Ensure frontend clamps `limit` to `<= 200`.

### 7.2 Scores all 0
- Ensure `computed_scores.*` exists for products.
- Run the precompute job/script to populate `computed_scores`.
