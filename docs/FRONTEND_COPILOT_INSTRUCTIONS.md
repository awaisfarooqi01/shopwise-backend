# GitHub Copilot Instructions for ShopWise Frontend

## Project Overview

ShopWise Pakistan Frontend - Next.js 14+ web application for AI-powered price comparison platform targeting Pakistani e-commerce market.

**For detailed architecture, pages, API mappings, and implementation guide, refer to `docs/FRONTEND_ARCHITECTURE.md`**

---

## Technology Stack

- **Framework:** Next.js 14+ (App Router)
- **Language:** TypeScript (strict mode)
- **Styling:** Tailwind CSS
- **Components:** ShadCN UI
- **State:** TanStack Query (server) + Zustand (client)
- **Forms:** React Hook Form + Zod
- **i18n:** next-intl (English, Urdu, Pashto)

---

## Code Style Guidelines

### Naming Conventions

```typescript
// Files: kebab-case
product-card.tsx, use-products.ts, auth-store.ts

// Components: PascalCase
export function ProductCard() {}

// Hooks: camelCase with 'use' prefix
export function useProducts() {}

// Types/Interfaces: PascalCase
interface ProductCardProps {}
type ProductFilters = {}

// Constants: UPPER_SNAKE_CASE
const API_BASE_URL = '';
const MAX_COMPARE_ITEMS = 4;
```

### Component Structure

```typescript
// Standard component structure
'use client'; // Only if needed

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';

// External imports first, then internal
import { Button } from '@/components/ui/button';
import { ProductCard } from '@/components/products/product-card';

interface Props {
  // Props definition
}

export function ComponentName({ prop1, prop2 }: Props) {
  // Hooks first
  // Then handlers
  // Then render
}
```

---

## Component Reusability Rules ⚠️

### CRITICAL: Reuse Components - Don't Duplicate

```typescript
// ✅ DO: Create ONE reusable ProductCard
<ProductCard product={product} variant="grid" />
<ProductCard product={product} variant="list" />
<ProductCard product={product} variant="compact" />

// ❌ DON'T: Create separate components for same pattern
// ProductGridCard.tsx
// ProductListCard.tsx  
// ProductCompactCard.tsx
```

### Component Variants Pattern

```typescript
// components/products/product-card.tsx
interface ProductCardProps {
  product: Product;
  variant?: 'default' | 'compact' | 'horizontal';
  showActions?: boolean;
  showCompare?: boolean;
}

export function ProductCard({ 
  product, 
  variant = 'default',
  showActions = true,
  showCompare = true 
}: ProductCardProps) {
  // Single component handles all variants
}
```

### Reusable Patterns to Follow

| Pattern | Single Component | Variants |
|---------|------------------|----------|
| Product Card | `ProductCard` | grid, list, compact, featured |
| Empty State | `EmptyState` | no-results, no-alerts, no-history |
| Loading | `Skeleton` | card, list, table, page |
| Price Display | `PriceDisplay` | default, sale, compact |
| Rating | `RatingStars` | display, interactive |
| Badge | `StatusBadge` | stock, discount, trending |

---

## Server vs Client Components

```typescript
// Default: Server Component (no directive needed)
async function ProductPage() {
  const product = await fetchProduct(id);
  return <ProductDetail product={product} />;
}

// Client Component: Only when needed
'use client';
function SearchBar() {
  const [query, setQuery] = useState('');
  // Interactive elements, hooks, browser APIs
}
```

### When to Use Client Components

- User interactions (onClick, onChange)
- React hooks (useState, useEffect)
- Browser APIs (localStorage, window)
- TanStack Query hooks
- Form handling

---

## Data Fetching Patterns

### Server Component (Recommended for initial data)

```typescript
// app/product/[id]/page.tsx
async function ProductPage({ params }: { params: { id: string } }) {
  const product = await productsApi.getById(params.id);
  return <ProductDetail product={product} />;
}
```

### Client Component (For dynamic/user data)

```typescript
'use client';
function AlertsList() {
  const { data, isLoading } = useQuery({
    queryKey: ['alerts'],
    queryFn: () => alertsApi.getAll(),
  });
}
```

---

## API Integration

### API Client Usage

```typescript
// lib/api/products.ts
import { apiClient } from './client';

export const productsApi = {
  getAll: (filters) => apiClient.get('/products', { params: filters }),
  getById: (id) => apiClient.get(`/products/${id}`),
  search: (query) => apiClient.get('/products/search', { params: query }),
};
```

### Query Keys Convention

```typescript
// lib/query-keys.ts
export const queryKeys = {
  products: {
    all: ['products'],
    detail: (id: string) => ['products', 'detail', id],
    search: (q: string) => ['products', 'search', q],
  },
};
```

---

## Form Handling

```typescript
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

function LoginForm() {
  const form = useForm({
    resolver: zodResolver(schema),
  });
}
```

---

## Styling Guidelines

### Tailwind Usage

```typescript
// ✅ Use Tailwind utilities
<div className="flex items-center gap-4 p-4 rounded-lg bg-card">

// ✅ Use cn() for conditional classes
<div className={cn(
  "base-classes",
  isActive && "active-classes",
  variant === 'compact' && "compact-classes"
)}>
```

### ShadCN Components First

Always check ShadCN UI before creating custom components:
- Button, Card, Input, Dialog, Sheet
- Table, Tabs, Accordion, Badge
- Form, Select, Checkbox, Slider
- Skeleton, Alert, Toast

---

## File Organization

```
components/
├── ui/              # ShadCN components (don't modify)
├── layout/          # Header, Footer, Sidebar
├── products/        # Product-related (ProductCard, ProductGrid)
├── search/          # Search components
├── shared/          # Reusable (EmptyState, Pagination, ErrorState)
```

---

## Performance Rules

1. **Use Server Components** by default
2. **Lazy load** below-fold content with `dynamic()`
3. **Use `next/image`** for all images
4. **Implement Suspense** boundaries for streaming
5. **Prefetch** on hover for critical links
6. **Memoize** expensive computations

---

## Don't Do This ❌

- ❌ Create duplicate components for same patterns
- ❌ Use `'use client'` unnecessarily
- ❌ Fetch data in useEffect when Server Component works
- ❌ Skip loading/error states
- ❌ Hardcode API URLs (use env variables)
- ❌ Ignore TypeScript errors
- ❌ Create custom components when ShadCN has one
- ❌ Use inline styles instead of Tailwind

## Always Do This ✅

- ✅ Check `docs/FRONTEND_ARCHITECTURE.md` for implementation details
- ✅ Reuse existing components with variants/props
- ✅ Add proper TypeScript types
- ✅ Handle loading, error, empty states
- ✅ Use ShadCN components from `@/components/ui`
- ✅ Follow the established folder structure
- ✅ Write self-documenting code

---

## Quick Reference

| Need | Location |
|------|----------|
| Page routes & APIs | `docs/FRONTEND_ARCHITECTURE.md` Section 3-4 |
| ShadCN components | `docs/FRONTEND_ARCHITECTURE.md` Section 5 |
| Folder structure | `docs/FRONTEND_ARCHITECTURE.md` Section 7 |
| State management | `docs/FRONTEND_ARCHITECTURE.md` Section 8 |
| API integration | `docs/FRONTEND_ARCHITECTURE.md` Section 9 |

---

**For comprehensive implementation details, always refer to `docs/FRONTEND_ARCHITECTURE.md`**
