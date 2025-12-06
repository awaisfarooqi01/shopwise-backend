# ShopWise Frontend Architecture Document

**Version:** 1.0.0  
**Last Updated:** December 4, 2025  
**Status:** In Progress  
**Project:** ShopWise Pakistan - AI-Powered Price Comparison Platform

---

## 📋 Table of Contents

1. [Overview](#1-overview)
2. [Technology Stack](#2-technology-stack)
3. [Pages/Screens Inventory](#3-pagesscreens-inventory)
4. [Page-Level Functional Breakdown](#4-page-level-functional-breakdown)
5. [ShadCN Component Usage Guide](#5-shadcn-component-usage-guide)
6. [UI/UX Flow & Navigation](#6-uiux-flow--navigation)
7. [Folder Structure](#7-folder-structure)
8. [State Management Strategy](#8-state-management-strategy)
9. [API Integration Plan](#9-api-integration-plan)
10. [Performance Recommendations](#10-performance-recommendations)

---

## 1. Overview

### 1.1 Project Description

ShopWise Pakistan is an intelligent web-based shopping assistant designed for Pakistani consumers. The platform aggregates product information from multiple e-commerce platforms (Daraz, PriceOye, Telemart, etc.) and provides:

- **Real-time price comparison** across platforms
- **Historical price tracking** with visual graphs
- **AI-powered price predictions** for optimal purchase timing
- **Review sentiment analysis** with fake review detection
- **Personalized price drop alerts**
- **Multilingual support** (English, Urdu, Pashto)

### 1.2 Backend API Integration

| Environment | Base URL |
|-------------|----------|
| Development | `http://localhost:5000/api/v1` |
| Production | `https://api.shopwise.pk/api/v1` |

### 1.3 Target Users

| User Type | Description |
|-----------|-------------|
| **Guest Users** | Browse products, compare prices, view reviews |
| **Registered Users** | All guest features + alerts, history, preferences |
| **Admin Users** | Platform management, analytics dashboard |

### 1.4 Supported Languages

- English (en) - Default
- Urdu (ur) - RTL Support
- Pashto (ps) - RTL Support

---

## 2. Technology Stack

### 2.1 Core Technologies

| Technology | Version | Purpose |
|------------|---------|---------|
| **Next.js** | 14.x+ | React Framework with App Router |
| **TypeScript** | 5.x+ | Type Safety & Developer Experience |
| **Tailwind CSS** | 3.x+ | Utility-First Styling |
| **ShadCN UI** | Latest | Accessible Component Library |

### 2.2 State & Data Management

| Library | Purpose |
|---------|---------|
| **TanStack Query (React Query)** | Server state, caching, data fetching |
| **Zustand** | Client-side global state (cart, comparison list, UI state) |
| **React Hook Form** | Form state management |
| **Zod** | Schema validation (forms & API responses) |

### 2.3 Additional Libraries

| Library | Purpose |
|---------|---------|
| **next-intl** | Internationalization (i18n) |
| **next-themes** | Dark/Light mode |
| **Recharts** | Price history charts |
| **date-fns** | Date formatting |
| **lucide-react** | Icons |
| **nuqs** | URL state management for filters |
| **axios** | HTTP client |

### 2.4 Development Tools

| Tool | Purpose |
|------|---------|
| **ESLint** | Code linting |
| **Prettier** | Code formatting |
| **Husky** | Git hooks |
| **Jest + React Testing Library** | Unit testing |
| **Playwright** | E2E testing |

---

## 3. Pages/Screens Inventory

### 3.1 Public Pages (No Authentication Required)

#### 🏠 **Home & Discovery Module**

| Page | Route | Purpose | APIs Used |
|------|-------|---------|-----------|
| **Home Page** | `/` | Landing page with featured products, deals, trending items, category showcase | `GET /products/featured`, `GET /products/trending`, `GET /products/deals`, `GET /categories` |
| **Search Results** | `/search` | Display search results with filters | `GET /products/search`, `GET /products/filters`, `GET /search/trending` |
| **Category Listing** | `/categories` | Browse all categories | `GET /categories`, `GET /categories/tree` |
| **Category Products** | `/category/[slug]` | Products filtered by category | `GET /categories/:id/products`, `GET /categories/:id` |

#### 📦 **Product Module**

| Page | Route | Purpose | APIs Used |
|------|-------|---------|-----------|
| **Product Listing** | `/products` | All products with advanced filters | `GET /products`, `GET /products/filters`, `GET /brands` |
| **Product Detail** | `/product/[id]` | Complete product information | `GET /products/:id`, `GET /products/:id/similar`, `GET /products/:id/reviews`, `GET /products/:id/price-history` |
| **Product Comparison** | `/compare` | Side-by-side product comparison | `POST /products/compare` |
| **Price History** | `/product/[id]/price-history` | Detailed price trends (can be tab in detail) | `GET /products/:id/price-history` |

#### 🏪 **Platform Module**

| Page | Route | Purpose | APIs Used |
|------|-------|---------|-----------|
| **Platforms List** | `/platforms` | View all e-commerce platforms | `GET /platforms`, `GET /platforms/active` |
| **Platform Products** | `/platform/[id]` | Products from specific platform | `GET /platforms/:id/products`, `GET /platforms/:id` |

#### 🏷️ **Brand Module**

| Page | Route | Purpose | APIs Used |
|------|-------|---------|-----------|
| **Brands List** | `/brands` | Browse all brands | `GET /brands`, `GET /brands/top` |
| **Brand Products** | `/brand/[slug]` | Products by brand | `GET /brands/:id/products`, `GET /brands/:id` |

#### 📄 **Static Pages**

| Page | Route | Purpose |
|------|-------|---------|
| **About Us** | `/about` | Company information |
| **Contact** | `/contact` | Contact form |
| **Privacy Policy** | `/privacy` | Privacy policy |
| **Terms of Service** | `/terms` | Terms and conditions |
| **FAQ** | `/faq` | Frequently asked questions |

---

### 3.2 Authentication Pages

| Page | Route | Purpose | APIs Used |
|------|-------|---------|-----------|
| **Login** | `/login` | User authentication | `POST /auth/login` |
| **Register** | `/register` | New user registration | `POST /auth/register` |
| **Forgot Password** | `/forgot-password` | Request password reset | `POST /auth/forgot-password` |
| **Reset Password** | `/reset-password/[token]` | Reset password with token | `POST /auth/reset-password` |

---

### 3.3 Protected Pages (Authentication Required)

#### 👤 **User Account Module**

| Page | Route | Purpose | APIs Used |
|------|-------|---------|-----------|
| **Dashboard** | `/dashboard` | User overview, stats, quick actions | `GET /auth/me`, `GET /users/stats`, `GET /users/activity` |
| **Profile Settings** | `/dashboard/profile` | Update personal information | `GET /users/profile`, `PUT /users/profile` |
| **Preferences** | `/dashboard/preferences` | Notification & category preferences | `GET /users/profile`, `PUT /users/preferences` |
| **Change Password** | `/dashboard/security` | Password management | `PUT /auth/change-password` |

#### 🔔 **Alerts & Notifications Module**

| Page | Route | Purpose | APIs Used |
|------|-------|---------|-----------|
| **Price Alerts** | `/dashboard/alerts` | Manage price drop alerts | `GET /alerts`, `POST /alerts`, `PUT /alerts/:id`, `DELETE /alerts/:id` |
| **Notifications** | `/dashboard/notifications` | View all notifications | `GET /notifications`, `PUT /notifications/:id/read`, `PUT /notifications/read-all` |

#### 🔍 **History Module**

| Page | Route | Purpose | APIs Used |
|------|-------|---------|-----------|
| **Search History** | `/dashboard/history` | View past searches | `GET /search/history`, `DELETE /search/history` |

---

### 3.4 Admin Pages (Admin Role Required)

| Page | Route | Purpose | APIs Used |
|------|-------|---------|-----------|
| **Admin Dashboard** | `/admin` | Admin overview & analytics | `GET /analytics/*` |
| **Manage Products** | `/admin/products` | CRUD products | `POST /admin/products`, `PUT /admin/products/:id` |
| **Manage Platforms** | `/admin/platforms` | CRUD platforms | `POST /platforms`, `PUT /platforms/:id` |
| **Manage Categories** | `/admin/categories` | Category management | Category admin APIs |
| **Manage Brands** | `/admin/brands` | Brand management | Brand admin APIs |
| **User Management** | `/admin/users` | Manage users | `GET /admin/users`, `PUT /admin/users/:id/status` |

---

### 3.5 Page Count Summary

| Category | Count |
|----------|-------|
| Public Pages | 14 |
| Auth Pages | 4 |
| Protected User Pages | 7 |
| Admin Pages | 6 |
| **Total Pages** | **31** |

---

### 3.6 Page Justification by API

Each page is justified by the backend APIs it consumes:

#### Why Home Page is Needed
- Consumes `GET /products/featured` → Showcase best products
- Consumes `GET /products/trending` → Show popular items
- Consumes `GET /products/deals` → Highlight discounts
- Consumes `GET /categories` → Quick category navigation

#### Why Product Detail Page is Needed
- Consumes `GET /products/:id` → Full product info with specs
- Consumes `GET /products/:id/reviews` → User reviews with sentiment
- Consumes `GET /products/:id/price-history` → Price trends graph
- Consumes `GET /products/:id/similar` → Related products

#### Why Comparison Page is Needed
- Consumes `POST /products/compare` → Side-by-side spec comparison
- Core feature for price comparison platform

#### Why Alerts Page is Needed
- Consumes `GET /alerts` → List user's price alerts
- Consumes `POST /alerts` → Create new price drop alert
- Core feature for notifying users of price drops

#### Why Search Page is Needed
- Consumes `GET /products/search` → Full-text product search
- Consumes `GET /products/filters` → Dynamic filter options
- Consumes `GET /search/suggestions` → Autocomplete
- Primary discovery mechanism for users

---

## 4. Page-Level Functional Breakdown

### 4.1 Home Page (`/`)

#### Purpose
The main landing page that showcases the platform's value proposition, featured products, best deals, trending items, and category navigation.

#### UI Components Required

| Component | Description | API Source |
|-----------|-------------|------------|
| **HeroSection** | Main banner with search bar, value proposition | Static + `GET /search/trending` |
| **SearchBar** | Global search with autocomplete | `GET /search/suggestions` |
| **CategoryGrid** | Visual category navigation cards | `GET /categories` (level=0) |
| **FeaturedProducts** | Carousel/grid of featured products | `GET /products/featured` |
| **TrendingProducts** | Products trending this week | `GET /products/trending?period=7d` |
| **BestDeals** | Products with highest discounts | `GET /products/deals` |
| **PlatformLogos** | Trusted platforms showcase | `GET /platforms/active` |
| **TrendingSearches** | Popular search terms | `GET /search/trending` |

#### Data Fetching Strategy

```typescript
// Server Component - fetched at build/request time
async function HomePage() {
  const [featured, trending, deals, categories] = await Promise.all([
    api.products.getFeatured({ limit: 8 }),
    api.products.getTrending({ period: '7d', limit: 8 }),
    api.products.getDeals({ limit: 8 }),
    api.categories.getAll({ level: 0 })
  ]);
  
  return <HomePageClient data={{ featured, trending, deals, categories }} />;
}
```

#### Server vs Client Components

| Component | Type | Reason |
|-----------|------|--------|
| HeroSection | Server | Static content, SEO |
| SearchBar | Client | User interaction, autocomplete |
| CategoryGrid | Server | Static data, SEO |
| FeaturedProducts | Server | Initial data, hydrate for interactions |
| TrendingProducts | Server | Cacheable data |
| BestDeals | Server | Cacheable data |

#### Caching Strategy

| Data | Strategy | Revalidation |
|------|----------|--------------|
| Categories | ISR | 24 hours |
| Featured Products | ISR | 1 hour |
| Trending Products | ISR | 15 minutes |
| Best Deals | ISR | 15 minutes |
| Search Suggestions | Client (TanStack Query) | 5 minutes stale time |

---

### 4.2 Search Results Page (`/search`)

#### Purpose
Display search results with comprehensive filtering, sorting, and pagination capabilities.

#### UI Components Required

| Component | Description | API Source |
|-----------|-------------|------------|
| **SearchHeader** | Search query display, result count | `GET /products/search` |
| **FilterSidebar** | Dynamic filters (category, brand, price, rating, platform) | `GET /products/filters` |
| **ActiveFilters** | Chips showing applied filters | URL state |
| **SortDropdown** | Sort by price, rating, relevance | URL state |
| **ProductGrid** | Responsive product cards grid | `GET /products/search` |
| **ProductCard** | Individual product preview | From search results |
| **Pagination** | Page navigation | From search results |
| **NoResults** | Empty state with suggestions | Static |
| **SearchSuggestions** | "Did you mean" suggestions | `GET /search/suggestions` |

#### Data Fetching Strategy

```typescript
// app/search/page.tsx - Server Component
interface SearchPageProps {
  searchParams: {
    q?: string;
    page?: string;
    category?: string;
    brand?: string;
    min_price?: string;
    max_price?: string;
    sort_by?: string;
    order?: string;
  };
}

async function SearchPage({ searchParams }: SearchPageProps) {
  const [results, filters] = await Promise.all([
    api.products.search(searchParams),
    api.products.getFilters({ category: searchParams.category })
  ]);
  
  return <SearchPageClient results={results} filters={filters} />;
}
```

#### Server vs Client Components

| Component | Type | Reason |
|-----------|------|--------|
| SearchHeader | Server | SEO, static render |
| FilterSidebar | Client | User interactions, dynamic updates |
| ActiveFilters | Client | Dynamic based on URL |
| SortDropdown | Client | User interaction |
| ProductGrid | Server | Initial render, SEO |
| ProductCard | Server | Part of grid |
| Pagination | Client | Navigation interaction |

#### Caching Strategy

| Data | Strategy | Revalidation |
|------|----------|--------------|
| Search Results | Dynamic | No cache (personalized) |
| Filter Options | ISR | 1 hour |
| Search on Client | TanStack Query | 2 minutes stale time |

#### URL State Management

```typescript
// Using nuqs for URL state
const [filters, setFilters] = useQueryStates({
  q: parseAsString,
  page: parseAsInteger.withDefault(1),
  category: parseAsString,
  brand: parseAsArrayOf(parseAsString),
  min_price: parseAsInteger,
  max_price: parseAsInteger,
  sort_by: parseAsStringLiteral(['price', 'rating', 'relevance']),
  order: parseAsStringLiteral(['asc', 'desc'])
});
```

---

## 5. ShadCN Component Usage Guide

### 5.1 Component Mapping by Page

#### Home Page Components

| UI Element | ShadCN Component | Usage |
|------------|------------------|-------|
| Search Bar | `Input`, `Command` | Search with autocomplete |
| Category Cards | `Card`, `CardHeader`, `CardContent` | Category display |
| Product Cards | `Card`, `Badge`, `Button` | Product preview |
| Product Carousel | Custom + `Button` | Navigation arrows |
| Platform Logos | `Avatar` | Platform icons |

#### Search/Listing Page Components

| UI Element | ShadCN Component | Usage |
|------------|------------------|-------|
| Filter Sidebar | `Accordion`, `Checkbox`, `Slider`, `RadioGroup` | Collapsible filters |
| Active Filters | `Badge` with close button | Filter chips |
| Sort Dropdown | `Select` | Sort options |
| Product Grid | `Card`, `Badge`, `Button` | Product cards |
| Pagination | `Pagination`, `Button` | Page navigation |
| Loading State | `Skeleton` | Loading placeholders |

#### Product Detail Page Components

| UI Element | ShadCN Component | Usage |
|------------|------------------|-------|
| Breadcrumb | `Breadcrumb` | Navigation path |
| Image Gallery | `Carousel`, `Dialog` | Image viewer |
| Price Display | `Badge` (for discount) | Price styling |
| Specifications | `Table` | Spec display |
| Variant Selector | `RadioGroup`, `ToggleGroup` | Options selection |
| Tabs | `Tabs`, `TabsList`, `TabsContent` | Reviews/History tabs |
| Reviews | `Card`, `Avatar`, `Progress` | Review display |
| Rating Stars | Custom with `lucide-react` | Star rating |
| Alert Dialog | `Dialog`, `Form`, `Input` | Create price alert |
| Share | `DropdownMenu`, `Button` | Share options |

#### Comparison Page Components

| UI Element | ShadCN Component | Usage |
|------------|------------------|-------|
| Compare Table | `Table`, `TableHeader`, `TableRow` | Side-by-side |
| Winner Badge | `Badge` | Highlight winner |
| Remove Button | `Button` variant="ghost" | Remove product |
| Add Product | `Command`, `Dialog` | Product search |

#### Dashboard Components

| UI Element | ShadCN Component | Usage |
|------------|------------------|-------|
| Stats Cards | `Card`, `CardHeader`, `CardContent` | Metric display |
| Alerts List | `Card`, `Badge`, `Button` | Alert items |
| Notifications | `Card`, `Badge` | Notification items |
| Profile Form | `Form`, `Input`, `Select` | Edit profile |
| Data Tables | `Table`, `DataTable` | List views |

#### Authentication Components

| UI Element | ShadCN Component | Usage |
|------------|------------------|-------|
| Login Form | `Card`, `Form`, `Input`, `Button` | Auth form |
| Password Input | `Input` type="password" | Password field |
| Language Select | `Select` | Language picker |
| Terms Checkbox | `Checkbox`, `Label` | Terms acceptance |

### 5.2 Common Component Patterns

#### Product Card Component

```tsx
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

function ProductCard({ product }: { product: Product }) {
  return (
    <Card className="group hover:shadow-lg transition-shadow">
      <CardContent className="p-0">
        <div className="relative aspect-square">
          <Image 
            src={product.media.images[0]?.url} 
            alt={product.name}
            fill
            className="object-cover"
          />
          {product.sale_percentage > 0 && (
            <Badge className="absolute top-2 right-2" variant="destructive">
              -{product.sale_percentage}%
            </Badge>
          )}
        </div>
        <div className="p-4">
          <p className="text-sm text-muted-foreground">{product.brand}</p>
          <h3 className="font-semibold line-clamp-2">{product.name}</h3>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-lg font-bold">
              PKR {product.sale_price || product.price}
            </span>
            {product.sale_price && (
              <span className="text-sm text-muted-foreground line-through">
                PKR {product.price}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 mt-1">
            <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
            <span className="text-sm">{product.average_rating}</span>
            <span className="text-sm text-muted-foreground">
              ({product.review_count})
            </span>
          </div>
        </div>
      </CardContent>
      <CardFooter className="p-4 pt-0">
        <Button className="w-full" variant="outline">
          View Details
        </Button>
      </CardFooter>
    </Card>
  );
}
```

#### Filter Sidebar Component

```tsx
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";

function FilterSidebar({ filters, onChange }) {
  return (
    <aside className="w-64 space-y-4">
      <Accordion type="multiple" defaultValue={["category", "brand", "price"]}>
        {/* Category Filter */}
        <AccordionItem value="category">
          <AccordionTrigger>Category</AccordionTrigger>
          <AccordionContent>
            <div className="space-y-2">
              {filters.categories.map((cat) => (
                <label key={cat._id} className="flex items-center gap-2">
                  <Checkbox 
                    checked={selectedCategories.includes(cat._id)}
                    onCheckedChange={(checked) => onCategoryChange(cat._id, checked)}
                  />
                  <span>{cat.name}</span>
                  <span className="text-muted-foreground">({cat.count})</span>
                </label>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Brand Filter */}
        <AccordionItem value="brand">
          <AccordionTrigger>Brand</AccordionTrigger>
          <AccordionContent>
            <div className="space-y-2">
              {filters.brands.map((brand) => (
                <label key={brand} className="flex items-center gap-2">
                  <Checkbox />
                  <span>{brand}</span>
                </label>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Price Range Filter */}
        <AccordionItem value="price">
          <AccordionTrigger>Price Range</AccordionTrigger>
          <AccordionContent>
            <Slider
              min={filters.priceRange.min}
              max={filters.priceRange.max}
              step={1000}
              value={[minPrice, maxPrice]}
              onValueChange={([min, max]) => onPriceChange(min, max)}
            />
            <div className="flex justify-between mt-2 text-sm">
              <span>PKR {minPrice}</span>
              <span>PKR {maxPrice}</span>
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </aside>
  );
}
```

#### Search Command Component

```tsx
import { Command, CommandDialog, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem } from "@/components/ui/command";

function SearchCommand() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  
  const { data: suggestions } = useQuery({
    queryKey: ['suggestions', query],
    queryFn: () => api.search.getSuggestions(query),
    enabled: query.length >= 2
  });

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <Search className="mr-2 h-4 w-4" />
        Search products...
      </Button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput 
          placeholder="Search products, brands, categories..." 
          value={query}
          onValueChange={setQuery}
        />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          {suggestions?.products && (
            <CommandGroup heading="Products">
              {suggestions.products.map((item) => (
                <CommandItem key={item._id}>
                  <span>{item.name}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {suggestions?.brands && (
            <CommandGroup heading="Brands">
              {suggestions.brands.map((brand) => (
                <CommandItem key={brand}>{brand}</CommandItem>
              ))}
            </CommandGroup>
          )}
        </CommandList>
      </CommandDialog>
    </>
  );
}
```

### 5.3 ShadCN Components Installation Checklist

```bash
# Core Components
npx shadcn-ui@latest add button
npx shadcn-ui@latest add card
npx shadcn-ui@latest add input
npx shadcn-ui@latest add badge
npx shadcn-ui@latest add skeleton

# Navigation
npx shadcn-ui@latest add navigation-menu
npx shadcn-ui@latest add breadcrumb
npx shadcn-ui@latest add tabs
npx shadcn-ui@latest add pagination

# Forms
npx shadcn-ui@latest add form
npx shadcn-ui@latest add select
npx shadcn-ui@latest add checkbox
npx shadcn-ui@latest add radio-group
npx shadcn-ui@latest add slider
npx shadcn-ui@latest add switch

# Data Display
npx shadcn-ui@latest add table
npx shadcn-ui@latest add accordion
npx shadcn-ui@latest add avatar
npx shadcn-ui@latest add progress

# Overlays
npx shadcn-ui@latest add dialog
npx shadcn-ui@latest add sheet
npx shadcn-ui@latest add dropdown-menu
npx shadcn-ui@latest add command
npx shadcn-ui@latest add alert-dialog
npx shadcn-ui@latest add toast

# Feedback
npx shadcn-ui@latest add alert
npx shadcn-ui@latest add sonner
```

---

## 6. UI/UX Flow & Navigation

### 6.1 Main Navigation Structure

```
┌─────────────────────────────────────────────────────────────────┐
│  HEADER (Sticky)                                                │
│  ┌─────────┬──────────────────────┬─────────────────────────┐  │
│  │  Logo   │     Search Bar       │  Auth / User Menu       │  │
│  └─────────┴──────────────────────┴─────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Categories │ Brands │ Deals │ Compare │ Platforms       │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

### 6.2 User Journey Flows

#### Flow 1: Guest Product Discovery

```
┌─────────┐    ┌──────────┐    ┌─────────────┐    ┌──────────────┐
│  Home   │───▶│  Search  │───▶│  Product    │───▶│  Compare     │
│  Page   │    │  Results │    │  Detail     │    │  Page        │
└─────────┘    └──────────┘    └─────────────┘    └──────────────┘
     │              │                │                    │
     ▼              ▼                ▼                    ▼
┌─────────┐    ┌──────────┐    ┌─────────────┐    ┌──────────────┐
│Category │    │  Filter  │    │  Reviews    │    │  Best Deal   │
│  Browse │    │  Refine  │    │  Tab        │    │  Highlight   │
└─────────┘    └──────────┘    └─────────────┘    └──────────────┘
```

#### Flow 2: Search to Purchase Decision

```
User enters search query
         │
         ▼
┌─────────────────────┐
│  Search Suggestions │  (GET /search/suggestions)
│  - Products         │
│  - Brands           │
│  - Categories       │
└─────────────────────┘
         │
         ▼
┌─────────────────────┐
│  Search Results     │  (GET /products/search)
│  - Product Grid     │
│  - Filters Sidebar  │
│  - Sort Options     │
└─────────────────────┘
         │
         ▼
┌─────────────────────┐
│  Product Detail     │  (GET /products/:id)
│  - Price History    │  (GET /products/:id/price-history)
│  - Reviews          │  (GET /products/:id/reviews)
│  - Similar Products │  (GET /products/:id/similar)
└─────────────────────┘
         │
         ├──────────────────────┐
         ▼                      ▼
┌─────────────────┐    ┌─────────────────┐
│  Add to Compare │    │  Create Alert   │
│  (Zustand)      │    │  (POST /alerts) │
└─────────────────┘    └─────────────────┘
         │
         ▼
┌─────────────────────┐
│  Compare Page       │  (POST /products/compare)
│  - Side by Side     │
│  - Spec Comparison  │
│  - Best Value       │
└─────────────────────┘
         │
         ▼
┌─────────────────────┐
│  External Purchase  │  (Redirect to platform)
│  - Daraz            │
│  - PriceOye         │
│  - Telemart         │
└─────────────────────┘
```

#### Flow 3: Registered User - Price Alert Journey

```
┌─────────┐    ┌──────────┐    ┌─────────────┐    ┌──────────────┐
│  Login  │───▶│ Product  │───▶│ Create      │───▶│  Dashboard   │
│         │    │ Detail   │    │ Alert Modal │    │  /alerts     │
└─────────┘    └──────────┘    └─────────────┘    └──────────────┘
                                     │
                                     ▼
                              ┌─────────────┐
                              │ Notification │
                              │ (when price  │
                              │  drops)      │
                              └─────────────┘
                                     │
                                     ▼
                              ┌─────────────┐
                              │  Product    │
                              │  Purchase   │
                              └─────────────┘
```

#### Flow 4: Category Browse Flow

```
┌─────────────┐
│  Home Page  │
│  Categories │
└──────┬──────┘
       │
       ▼
┌─────────────────────┐
│  Category Page      │  (GET /categories/:id)
│  ┌───────────────┐  │
│  │ Subcategories │  │  (GET /categories/:id/subcategories)
│  │ - Phones      │  │
│  │ - Laptops     │  │
│  │ - Tablets     │  │
│  └───────────────┘  │
└─────────────────────┘
       │
       ▼
┌─────────────────────┐
│  Subcategory        │  (GET /categories/:id/products)
│  Products Grid      │
│  + Filters          │
└─────────────────────┘
       │
       ▼
┌─────────────────────┐
│  Product Detail     │
└─────────────────────┘
```

### 6.3 Navigation Components

#### Header Navigation

```tsx
// components/layout/header.tsx
<header className="sticky top-0 z-50 border-b bg-background">
  <div className="container flex h-16 items-center justify-between">
    {/* Logo */}
    <Link href="/" className="flex items-center gap-2">
      <Logo />
      <span className="font-bold">ShopWise</span>
    </Link>

    {/* Search Bar - Desktop */}
    <div className="hidden md:flex flex-1 max-w-xl mx-8">
      <SearchCommand />
    </div>

    {/* Right Actions */}
    <div className="flex items-center gap-4">
      <CompareButton /> {/* Shows count badge */}
      <LanguageSwitcher />
      <ThemeToggle />
      {user ? <UserMenu /> : <AuthButtons />}
    </div>
  </div>

  {/* Main Navigation */}
  <nav className="container border-t">
    <NavigationMenu>
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Categories</NavigationMenuTrigger>
          <NavigationMenuContent>
            <CategoryMegaMenu />
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <Link href="/brands">Brands</Link>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <Link href="/products/deals">Deals</Link>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <Link href="/compare">Compare</Link>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  </nav>
</header>
```

#### Mobile Navigation

```tsx
// components/layout/mobile-nav.tsx
<Sheet>
  <SheetTrigger asChild>
    <Button variant="ghost" size="icon" className="md:hidden">
      <Menu className="h-5 w-5" />
    </Button>
  </SheetTrigger>
  <SheetContent side="left">
    <nav className="flex flex-col gap-4">
      <Link href="/">Home</Link>
      <Accordion type="single" collapsible>
        <AccordionItem value="categories">
          <AccordionTrigger>Categories</AccordionTrigger>
          <AccordionContent>
            {categories.map(cat => (
              <Link key={cat._id} href={`/category/${cat.slug}`}>
                {cat.name}
              </Link>
            ))}
          </AccordionContent>
        </AccordionItem>
      </Accordion>
      <Link href="/brands">Brands</Link>
      <Link href="/products/deals">Deals</Link>
      <Link href="/compare">Compare</Link>
    </nav>
  </SheetContent>
</Sheet>
```

### 6.4 Breadcrumb Patterns

```tsx
// Product Detail Breadcrumb
<Breadcrumb>
  <BreadcrumbList>
    <BreadcrumbItem>
      <BreadcrumbLink href="/">Home</BreadcrumbLink>
    </BreadcrumbItem>
    <BreadcrumbSeparator />
    <BreadcrumbItem>
      <BreadcrumbLink href="/category/electronics">Electronics</BreadcrumbLink>
    </BreadcrumbItem>
    <BreadcrumbSeparator />
    <BreadcrumbItem>
      <BreadcrumbLink href="/category/mobile-phones">Mobile Phones</BreadcrumbLink>
    </BreadcrumbItem>
    <BreadcrumbSeparator />
    <BreadcrumbItem>
      <BreadcrumbPage>Samsung Galaxy S23 Ultra</BreadcrumbPage>
    </BreadcrumbItem>
  </BreadcrumbList>
</Breadcrumb>
```

---

## 7. Folder Structure Recommendation

### 7.1 Complete Next.js Project Structure

```
shopwise-frontend/
├── app/                              # Next.js App Router
│   ├── (auth)/                       # Auth route group (no layout)
│   │   ├── login/
│   │   │   └── page.tsx
│   │   ├── register/
│   │   │   └── page.tsx
│   │   ├── forgot-password/
│   │   │   └── page.tsx
│   │   └── reset-password/
│   │       └── [token]/
│   │           └── page.tsx
│   │
│   ├── (main)/                       # Main layout group
│   │   ├── layout.tsx                # Header, Footer
│   │   ├── page.tsx                  # Home page
│   │   ├── search/
│   │   │   └── page.tsx
│   │   ├── products/
│   │   │   └── page.tsx
│   │   ├── product/
│   │   │   └── [id]/
│   │   │       ├── page.tsx
│   │   │       └── loading.tsx
│   │   ├── category/
│   │   │   └── [slug]/
│   │   │       └── page.tsx
│   │   ├── categories/
│   │   │   └── page.tsx
│   │   ├── brand/
│   │   │   └── [slug]/
│   │   │       └── page.tsx
│   │   ├── brands/
│   │   │   └── page.tsx
│   │   ├── platform/
│   │   │   └── [id]/
│   │   │       └── page.tsx
│   │   ├── platforms/
│   │   │   └── page.tsx
│   │   ├── compare/
│   │   │   └── page.tsx
│   │   ├── about/
│   │   │   └── page.tsx
│   │   ├── contact/
│   │   │   └── page.tsx
│   │   └── faq/
│   │       └── page.tsx
│   │
│   ├── (dashboard)/                  # Dashboard layout group
│   │   ├── layout.tsx                # Sidebar layout
│   │   ├── dashboard/
│   │   │   ├── page.tsx              # Overview
│   │   │   ├── profile/
│   │   │   │   └── page.tsx
│   │   │   ├── preferences/
│   │   │   │   └── page.tsx
│   │   │   ├── security/
│   │   │   │   └── page.tsx
│   │   │   ├── alerts/
│   │   │   │   └── page.tsx
│   │   │   ├── notifications/
│   │   │   │   └── page.tsx
│   │   │   └── history/
│   │   │       └── page.tsx
│   │
│   ├── (admin)/                      # Admin layout group
│   │   ├── layout.tsx
│   │   └── admin/
│   │       ├── page.tsx
│   │       ├── products/
│   │       ├── categories/
│   │       ├── brands/
│   │       ├── platforms/
│   │       └── users/
│   │
│   ├── api/                          # API Route Handlers (if needed)
│   │   └── auth/
│   │       └── [...nextauth]/
│   │           └── route.ts
│   │
│   ├── layout.tsx                    # Root layout
│   ├── loading.tsx                   # Global loading
│   ├── error.tsx                     # Global error
│   ├── not-found.tsx                 # 404 page
│   └── globals.css                   # Global styles
│
├── components/                       # Reusable Components
│   ├── ui/                           # ShadCN UI components
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── input.tsx
│   │   ├── dialog.tsx
│   │   ├── sheet.tsx
│   │   ├── table.tsx
│   │   ├── form.tsx
│   │   ├── skeleton.tsx
│   │   └── ...
│   │
│   ├── layout/                       # Layout components
│   │   ├── header.tsx
│   │   ├── footer.tsx
│   │   ├── mobile-nav.tsx
│   │   ├── sidebar.tsx
│   │   └── breadcrumb-nav.tsx
│   │
│   ├── products/                     # Product-related components
│   │   ├── product-card.tsx
│   │   ├── product-grid.tsx
│   │   ├── product-gallery.tsx
│   │   ├── product-info.tsx
│   │   ├── product-specs.tsx
│   │   ├── price-display.tsx
│   │   ├── price-history-chart.tsx
│   │   ├── variant-selector.tsx
│   │   └── similar-products.tsx
│   │
│   ├── search/                       # Search components
│   │   ├── search-command.tsx
│   │   ├── search-results.tsx
│   │   ├── filter-sidebar.tsx
│   │   ├── active-filters.tsx
│   │   └── sort-dropdown.tsx
│   │
│   ├── reviews/                      # Review components
│   │   ├── review-list.tsx
│   │   ├── review-card.tsx
│   │   ├── review-summary.tsx
│   │   ├── rating-stars.tsx
│   │   └── sentiment-badge.tsx
│   │
│   ├── compare/                      # Comparison components
│   │   ├── compare-table.tsx
│   │   ├── compare-button.tsx
│   │   ├── compare-drawer.tsx
│   │   └── product-selector.tsx
│   │
│   ├── alerts/                       # Alert components
│   │   ├── alert-card.tsx
│   │   ├── alert-list.tsx
│   │   ├── create-alert-dialog.tsx
│   │   └── edit-alert-dialog.tsx
│   │
│   ├── auth/                         # Auth components
│   │   ├── login-form.tsx
│   │   ├── register-form.tsx
│   │   ├── forgot-password-form.tsx
│   │   └── user-menu.tsx
│   │
│   ├── dashboard/                    # Dashboard components
│   │   ├── stats-cards.tsx
│   │   ├── recent-activity.tsx
│   │   ├── profile-form.tsx
│   │   └── preferences-form.tsx
│   │
│   └── shared/                       # Shared/common components
│       ├── pagination.tsx
│       ├── empty-state.tsx
│       ├── loading-spinner.tsx
│       ├── error-boundary.tsx
│       ├── language-switcher.tsx
│       └── theme-toggle.tsx
│
├── lib/                              # Core utilities
│   ├── api/                          # API client
│   │   ├── client.ts                 # Axios instance
│   │   ├── auth.ts                   # Auth API functions
│   │   ├── products.ts               # Products API functions
│   │   ├── categories.ts             # Categories API functions
│   │   ├── reviews.ts                # Reviews API functions
│   │   ├── alerts.ts                 # Alerts API functions
│   │   ├── notifications.ts          # Notifications API functions
│   │   ├── search.ts                 # Search API functions
│   │   ├── platforms.ts              # Platforms API functions
│   │   ├── brands.ts                 # Brands API functions
│   │   └── users.ts                  # User API functions
│   │
│   ├── utils.ts                      # Utility functions (cn, etc.)
│   ├── constants.ts                  # App constants
│   └── validations.ts                # Zod schemas
│
├── hooks/                            # Custom React hooks
│   ├── use-auth.ts                   # Authentication hook
│   ├── use-compare.ts                # Comparison hook
│   ├── use-alerts.ts                 # Alerts hook
│   ├── use-search.ts                 # Search hook
│   ├── use-debounce.ts               # Debounce hook
│   ├── use-local-storage.ts          # Local storage hook
│   └── use-media-query.ts            # Responsive hook
│
├── store/                            # Zustand stores
│   ├── compare-store.ts              # Comparison list state
│   ├── auth-store.ts                 # Auth state
│   └── ui-store.ts                   # UI state (modals, etc.)
│
├── types/                            # TypeScript types
│   ├── api.ts                        # API response types
│   ├── product.ts                    # Product types
│   ├── user.ts                       # User types
│   ├── category.ts                   # Category types
│   ├── review.ts                     # Review types
│   ├── alert.ts                      # Alert types
│   ├── notification.ts               # Notification types
│   └── index.ts                      # Type exports
│
├── providers/                        # React context providers
│   ├── query-provider.tsx            # TanStack Query provider
│   ├── theme-provider.tsx            # Theme provider
│   └── auth-provider.tsx             # Auth context provider
│
├── i18n/                             # Internationalization
│   ├── config.ts                     # i18n configuration
│   └── locales/
│       ├── en/
│       │   ├── common.json
│       │   └── products.json
│       ├── ur/
│       │   ├── common.json
│       │   └── products.json
│       └── ps/
│           ├── common.json
│           └── products.json
│
├── public/                           # Static assets
│   ├── images/
│   ├── icons/
│   └── fonts/
│
├── styles/                           # Additional styles
│   └── rtl.css                       # RTL support styles
│
├── middleware.ts                     # Next.js middleware (auth, i18n)
├── next.config.js                    # Next.js configuration
├── tailwind.config.ts                # Tailwind configuration
├── tsconfig.json                     # TypeScript configuration
├── components.json                   # ShadCN configuration
└── package.json
```

### 7.2 Key File Examples

#### Root Layout (`app/layout.tsx`)

```tsx
import { Inter } from 'next/font/google';
import { ThemeProvider } from '@/providers/theme-provider';
import { QueryProvider } from '@/providers/query-provider';
import { AuthProvider } from '@/providers/auth-provider';
import { Toaster } from '@/components/ui/sonner';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata = {
  title: 'ShopWise Pakistan - Smart Price Comparison',
  description: 'AI-powered price comparison for Pakistani e-commerce',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <QueryProvider>
            <AuthProvider>
              {children}
              <Toaster />
            </AuthProvider>
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
```

#### API Client (`lib/api/client.ts`)

```tsx
import axios from 'axios';
import { useAuthStore } from '@/store/auth-store';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - add auth token
apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor - handle token refresh
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      try {
        const refreshToken = useAuthStore.getState().refreshToken;
        const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
          refresh_token: refreshToken,
        });
        
        const { access_token } = response.data.data;
        useAuthStore.getState().setAccessToken(access_token);
        
        originalRequest.headers.Authorization = `Bearer ${access_token}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        useAuthStore.getState().logout();
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }
    
    return Promise.reject(error);
  }
);
```

---

## 8. State Management Strategy

### 8.1 State Categories

| State Type | Tool | Use Case |
|------------|------|----------|
| **Server State** | TanStack Query | API data, caching, synchronization |
| **Client State** | Zustand | Compare list, UI state, preferences |
| **Form State** | React Hook Form | Form inputs, validation |
| **URL State** | nuqs | Filters, pagination, search params |
| **Auth State** | Zustand + Cookies | Tokens, user session |

### 8.2 TanStack Query Setup

#### Query Provider

```tsx
// providers/query-provider.tsx
'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { useState } from 'react';

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000, // 1 minute
        gcTime: 5 * 60 * 1000, // 5 minutes (formerly cacheTime)
        retry: 1,
        refetchOnWindowFocus: false,
      },
    },
  }));

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}
```

#### Query Keys Factory

```tsx
// lib/query-keys.ts
export const queryKeys = {
  // Products
  products: {
    all: ['products'] as const,
    list: (filters: ProductFilters) => [...queryKeys.products.all, 'list', filters] as const,
    detail: (id: string) => [...queryKeys.products.all, 'detail', id] as const,
    similar: (id: string) => [...queryKeys.products.all, 'similar', id] as const,
    priceHistory: (id: string, period: string) => 
      [...queryKeys.products.all, 'price-history', id, period] as const,
    featured: () => [...queryKeys.products.all, 'featured'] as const,
    trending: (period: string) => [...queryKeys.products.all, 'trending', period] as const,
    deals: () => [...queryKeys.products.all, 'deals'] as const,
  },
  
  // Categories
  categories: {
    all: ['categories'] as const,
    tree: () => [...queryKeys.categories.all, 'tree'] as const,
    detail: (id: string) => [...queryKeys.categories.all, 'detail', id] as const,
    products: (id: string, filters: ProductFilters) => 
      [...queryKeys.categories.all, 'products', id, filters] as const,
  },
  
  // Reviews
  reviews: {
    all: ['reviews'] as const,
    byProduct: (productId: string, filters: ReviewFilters) => 
      [...queryKeys.reviews.all, 'product', productId, filters] as const,
    sentiment: (productId: string) => 
      [...queryKeys.reviews.all, 'sentiment', productId] as const,
  },
  
  // User
  user: {
    profile: ['user', 'profile'] as const,
    alerts: ['user', 'alerts'] as const,
    notifications: ['user', 'notifications'] as const,
    searchHistory: ['user', 'search-history'] as const,
  },
  
  // Search
  search: {
    results: (query: string, filters: SearchFilters) => 
      ['search', query, filters] as const,
    suggestions: (query: string) => ['search', 'suggestions', query] as const,
    trending: () => ['search', 'trending'] as const,
  },
};
```

#### Custom Query Hooks

```tsx
// hooks/use-products.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { productsApi } from '@/lib/api/products';
import { queryKeys } from '@/lib/query-keys';

export function useProduct(id: string) {
  return useQuery({
    queryKey: queryKeys.products.detail(id),
    queryFn: () => productsApi.getById(id),
    enabled: !!id,
  });
}

export function useProductSearch(filters: SearchFilters) {
  return useQuery({
    queryKey: queryKeys.search.results(filters.q, filters),
    queryFn: () => productsApi.search(filters),
    enabled: !!filters.q,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
}

export function useFeaturedProducts() {
  return useQuery({
    queryKey: queryKeys.products.featured(),
    queryFn: () => productsApi.getFeatured(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

export function usePriceHistory(productId: string, period: string = '30d') {
  return useQuery({
    queryKey: queryKeys.products.priceHistory(productId, period),
    queryFn: () => productsApi.getPriceHistory(productId, period),
    enabled: !!productId,
  });
}

export function useCompareProducts() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (productIds: string[]) => productsApi.compare(productIds),
    onSuccess: (data) => {
      // Cache the comparison result
      queryClient.setQueryData(['compare', data.product_ids], data);
    },
  });
}
```

### 8.3 Zustand Stores

#### Compare Store

```tsx
// store/compare-store.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface CompareStore {
  compareList: string[];
  maxItems: number;
  addToCompare: (productId: string) => void;
  removeFromCompare: (productId: string) => void;
  clearCompare: () => void;
  isInCompare: (productId: string) => boolean;
}

export const useCompareStore = create<CompareStore>()(
  persist(
    (set, get) => ({
      compareList: [],
      maxItems: 4,
      
      addToCompare: (productId) => {
        const { compareList, maxItems } = get();
        if (compareList.length < maxItems && !compareList.includes(productId)) {
          set({ compareList: [...compareList, productId] });
        }
      },
      
      removeFromCompare: (productId) => {
        set({ compareList: get().compareList.filter(id => id !== productId) });
      },
      
      clearCompare: () => set({ compareList: [] }),
      
      isInCompare: (productId) => get().compareList.includes(productId),
    }),
    {
      name: 'shopwise-compare',
    }
  )
);
```

#### Auth Store

```tsx
// store/auth-store.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface User {
  _id: string;
  name: string;
  email: string;
  language_preference: string;
}

interface AuthStore {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  setAuth: (user: User, tokens: { access_token: string; refresh_token: string }) => void;
  setAccessToken: (token: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      
      setAuth: (user, tokens) => set({
        user,
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        isAuthenticated: true,
      }),
      
      setAccessToken: (token) => set({ accessToken: token }),
      
      logout: () => set({
        user: null,
        accessToken: null,
        refreshToken: null,
        isAuthenticated: false,
      }),
    }),
    {
      name: 'shopwise-auth',
      partialize: (state) => ({
        refreshToken: state.refreshToken,
      }),
    }
  )
);
```

### 8.4 URL State with nuqs

```tsx
// hooks/use-product-filters.ts
import { useQueryStates, parseAsString, parseAsInteger, parseAsArrayOf } from 'nuqs';

export function useProductFilters() {
  return useQueryStates({
    q: parseAsString,
    page: parseAsInteger.withDefault(1),
    limit: parseAsInteger.withDefault(20),
    category: parseAsString,
    brand: parseAsArrayOf(parseAsString),
    min_price: parseAsInteger,
    max_price: parseAsInteger,
    platform: parseAsString,
    sort_by: parseAsString.withDefault('relevance'),
    order: parseAsString.withDefault('desc'),
    availability: parseAsString,
    rating_min: parseAsInteger,
  });
}
```

### 8.5 When to Use What

| Scenario | Solution |
|----------|----------|
| Fetching product list | TanStack Query |
| Product filters in URL | nuqs |
| Compare list persistence | Zustand + localStorage |
| Form inputs | React Hook Form |
| Auth tokens | Zustand + persist |
| Modal open/close | React useState |
| Theme preference | next-themes |
| Language preference | next-intl + cookies |

---

## 9. API Integration Plan

### 9.1 API Function Mapping

#### Authentication APIs

| API Endpoint | Frontend Function | UI Component | Hook |
|--------------|-------------------|--------------|------|
| `POST /auth/register` | `authApi.register()` | `RegisterForm` | `useRegister()` |
| `POST /auth/login` | `authApi.login()` | `LoginForm` | `useLogin()` |
| `POST /auth/logout` | `authApi.logout()` | `UserMenu` | `useLogout()` |
| `POST /auth/refresh` | `authApi.refresh()` | Auto (interceptor) | - |
| `GET /auth/me` | `authApi.me()` | `UserMenu`, `Dashboard` | `useCurrentUser()` |
| `POST /auth/forgot-password` | `authApi.forgotPassword()` | `ForgotPasswordForm` | `useForgotPassword()` |
| `POST /auth/reset-password` | `authApi.resetPassword()` | `ResetPasswordForm` | `useResetPassword()` |

#### Product APIs

| API Endpoint | Frontend Function | UI Component | Hook |
|--------------|-------------------|--------------|------|
| `GET /products` | `productsApi.getAll()` | `ProductGrid` | `useProducts()` |
| `GET /products/search` | `productsApi.search()` | `SearchResults` | `useProductSearch()` |
| `GET /products/:id` | `productsApi.getById()` | `ProductDetail` | `useProduct()` |
| `GET /products/:id/similar` | `productsApi.getSimilar()` | `SimilarProducts` | `useSimilarProducts()` |
| `GET /products/featured` | `productsApi.getFeatured()` | `FeaturedProducts` | `useFeaturedProducts()` |
| `GET /products/trending` | `productsApi.getTrending()` | `TrendingProducts` | `useTrendingProducts()` |
| `GET /products/deals` | `productsApi.getDeals()` | `BestDeals` | `useDeals()` |
| `GET /products/:id/price-history` | `productsApi.getPriceHistory()` | `PriceHistoryChart` | `usePriceHistory()` |
| `GET /products/filters` | `productsApi.getFilters()` | `FilterSidebar` | `useFilters()` |
| `POST /products/compare` | `productsApi.compare()` | `CompareTable` | `useCompareProducts()` |

#### Review APIs

| API Endpoint | Frontend Function | UI Component | Hook |
|--------------|-------------------|--------------|------|
| `GET /products/:id/reviews` | `reviewsApi.getByProduct()` | `ReviewList` | `useProductReviews()` |
| `GET /products/:id/reviews/sentiment` | `reviewsApi.getSentiment()` | `ReviewSummary` | `useReviewSentiment()` |
| `POST /reviews/:id/helpful` | `reviewsApi.markHelpful()` | `ReviewCard` | `useMarkHelpful()` |

#### Alert APIs

| API Endpoint | Frontend Function | UI Component | Hook |
|--------------|-------------------|--------------|------|
| `GET /alerts` | `alertsApi.getAll()` | `AlertsList` | `useAlerts()` |
| `POST /alerts` | `alertsApi.create()` | `CreateAlertDialog` | `useCreateAlert()` |
| `PUT /alerts/:id` | `alertsApi.update()` | `EditAlertDialog` | `useUpdateAlert()` |
| `DELETE /alerts/:id` | `alertsApi.delete()` | `AlertCard` | `useDeleteAlert()` |

### 9.2 API Functions Implementation

```tsx
// lib/api/products.ts
import { apiClient } from './client';
import type { Product, ProductFilters, PriceHistory, CompareResult } from '@/types';

export const productsApi = {
  getAll: async (filters: ProductFilters) => {
    const { data } = await apiClient.get('/products', { params: filters });
    return data.data;
  },
  
  search: async (params: SearchParams) => {
    const { data } = await apiClient.get('/products/search', { params });
    return data.data;
  },
  
  getById: async (id: string): Promise<Product> => {
    const { data } = await apiClient.get(`/products/${id}`);
    return data.data;
  },
  
  getSimilar: async (id: string, limit = 6) => {
    const { data } = await apiClient.get(`/products/${id}/similar`, { 
      params: { limit } 
    });
    return data.data;
  },
  
  getFeatured: async (limit = 8) => {
    const { data } = await apiClient.get('/products/featured', { 
      params: { limit } 
    });
    return data.data;
  },
  
  getTrending: async (period = '7d', limit = 8) => {
    const { data } = await apiClient.get('/products/trending', { 
      params: { period, limit } 
    });
    return data.data;
  },
  
  getDeals: async (limit = 8) => {
    const { data } = await apiClient.get('/products/deals', { 
      params: { limit } 
    });
    return data.data;
  },
  
  getPriceHistory: async (id: string, period = '30d'): Promise<PriceHistory> => {
    const { data } = await apiClient.get(`/products/${id}/price-history`, { 
      params: { period } 
    });
    return data.data;
  },
  
  getFilters: async (category?: string) => {
    const { data } = await apiClient.get('/products/filters', { 
      params: { category } 
    });
    return data.data;
  },
  
  compare: async (productIds: string[]): Promise<CompareResult> => {
    const { data } = await apiClient.post('/products/compare', { 
      product_ids: productIds 
    });
    return data.data;
  },
};
```

### 9.3 Loading, Error, and Empty States

```tsx
// components/shared/query-states.tsx
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle, SearchX } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Loading State
export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="space-y-3">
          <Skeleton className="aspect-square rounded-lg" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-6 w-1/3" />
        </div>
      ))}
    </div>
  );
}

// Error State
export function ErrorState({ 
  message = 'Something went wrong', 
  onRetry 
}: { 
  message?: string; 
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <AlertCircle className="h-12 w-12 text-destructive mb-4" />
      <h3 className="text-lg font-semibold">Error</h3>
      <p className="text-muted-foreground mb-4">{message}</p>
      {onRetry && (
        <Button onClick={onRetry} variant="outline">
          Try Again
        </Button>
      )}
    </div>
  );
}

// Empty State
export function EmptyState({ 
  title = 'No results found',
  description = 'Try adjusting your filters or search terms.',
  action,
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <SearchX className="h-12 w-12 text-muted-foreground mb-4" />
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="text-muted-foreground mb-4">{description}</p>
      {action}
    </div>
  );
}
```

### 9.4 Pagination Pattern

```tsx
// components/shared/pagination.tsx
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  PaginationEllipsis,
} from '@/components/ui/pagination';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function ProductPagination({ currentPage, totalPages, onPageChange }: PaginationProps) {
  const pages = generatePageNumbers(currentPage, totalPages);
  
  return (
    <Pagination>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious 
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
          />
        </PaginationItem>
        
        {pages.map((page, i) => (
          <PaginationItem key={i}>
            {page === 'ellipsis' ? (
              <PaginationEllipsis />
            ) : (
              <PaginationLink
                isActive={page === currentPage}
                onClick={() => onPageChange(page)}
              >
                {page}
              </PaginationLink>
            )}
          </PaginationItem>
        ))}
        
        <PaginationItem>
          <PaginationNext 
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
```

---

## 10. Performance Recommendations

### 10.1 Caching Strategy Summary

| Data Type | Strategy | TTL | Revalidation |
|-----------|----------|-----|--------------|
| **Categories** | ISR | 24h | On deploy |
| **Featured Products** | ISR | 1h | Background |
| **Trending Products** | ISR | 15m | Background |
| **Best Deals** | ISR | 15m | Background |
| **Product Detail** | ISR | 15m | On demand |
| **Price History** | ISR | 1h | On demand |
| **Search Results** | Dynamic | - | Real-time |
| **User Alerts** | Client Query | 30s | Polling |
| **Notifications** | Client Query | 30s | Polling |

### 10.2 Image Optimization

```tsx
// components/products/product-image.tsx
import Image from 'next/image';

export function ProductImage({ 
  src, 
  alt, 
  priority = false 
}: { 
  src: string; 
  alt: string; 
  priority?: boolean;
}) {
  return (
    <div className="relative aspect-square overflow-hidden rounded-lg bg-muted">
      <Image
        src={src}
        alt={alt}
        fill
        sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
        className="object-cover transition-transform group-hover:scale-105"
        priority={priority}
        placeholder="blur"
        blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBD..."
      />
    </div>
  );
}
```

### 10.3 Lazy Loading & Code Splitting

```tsx
// Lazy load heavy components
import dynamic from 'next/dynamic';

// Price History Chart - heavy chart library
const PriceHistoryChart = dynamic(
  () => import('@/components/products/price-history-chart'),
  { 
    loading: () => <Skeleton className="h-64 w-full" />,
    ssr: false 
  }
);

// Review Section - below fold
const ReviewSection = dynamic(
  () => import('@/components/reviews/review-section'),
  { loading: () => <ReviewSectionSkeleton /> }
);

// Compare Drawer - interaction required
const CompareDrawer = dynamic(
  () => import('@/components/compare/compare-drawer'),
  { ssr: false }
);
```

### 10.4 Suspense Boundaries

```tsx
// app/(main)/product/[id]/page.tsx
import { Suspense } from 'react';
import { ProductInfo } from '@/components/products/product-info';
import { SimilarProducts } from '@/components/products/similar-products';
import { ReviewSection } from '@/components/reviews/review-section';

export default async function ProductPage({ params }: { params: { id: string } }) {
  const product = await getProduct(params.id);
  
  return (
    <div>
      {/* Critical content - rendered immediately */}
      <ProductInfo product={product} />
      
      {/* Non-critical - can stream */}
      <Suspense fallback={<PriceHistorySkeleton />}>
        <PriceHistorySection productId={params.id} />
      </Suspense>
      
      <Suspense fallback={<ReviewSectionSkeleton />}>
        <ReviewSection productId={params.id} />
      </Suspense>
      
      <Suspense fallback={<SimilarProductsSkeleton />}>
        <SimilarProducts productId={params.id} />
      </Suspense>
    </div>
  );
}
```

### 10.5 Prefetching Strategies

```tsx
// Prefetch on hover
import { useQueryClient } from '@tanstack/react-query';
import { productsApi } from '@/lib/api/products';
import { queryKeys } from '@/lib/query-keys';

function ProductCard({ product }: { product: Product }) {
  const queryClient = useQueryClient();
  
  const prefetchProduct = () => {
    queryClient.prefetchQuery({
      queryKey: queryKeys.products.detail(product._id),
      queryFn: () => productsApi.getById(product._id),
      staleTime: 5 * 60 * 1000,
    });
  };
  
  return (
    <Link 
      href={`/product/${product._id}`}
      onMouseEnter={prefetchProduct}
      onFocus={prefetchProduct}
    >
      {/* Card content */}
    </Link>
  );
}
```

### 10.6 Bundle Optimization

```js
// next.config.js
/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: ['example.com', 'daraz.pk', 'priceoye.pk'],
    formats: ['image/avif', 'image/webp'],
  },
  experimental: {
    optimizePackageImports: ['lucide-react', '@radix-ui/react-icons'],
  },
  // Reduce bundle size
  modularizeImports: {
    'lucide-react': {
      transform: 'lucide-react/dist/esm/icons/{{member}}',
    },
  },
};

module.exports = nextConfig;
```

### 10.7 Performance Monitoring

```tsx
// components/shared/web-vitals.tsx
'use client';

import { useReportWebVitals } from 'next/web-vitals';

export function WebVitals() {
  useReportWebVitals((metric) => {
    // Send to analytics
    console.log(metric);
    
    // Example: Send to custom analytics
    // analytics.track('web-vital', {
    //   name: metric.name,
    //   value: metric.value,
    //   rating: metric.rating,
    // });
  });
  
  return null;
}
```

### 10.8 ShadCN Optimization Tips

1. **Import only needed components** - Don't import entire component libraries
2. **Use `forwardRef` patterns** - Prevents unnecessary re-renders
3. **Memoize complex components** - Use `React.memo` for static cards
4. **Virtualize long lists** - Use `@tanstack/react-virtual` for product grids
5. **Debounce search inputs** - Prevent excessive API calls

```tsx
// Example: Virtualized Product Grid
import { useVirtualizer } from '@tanstack/react-virtual';

function VirtualizedProductGrid({ products }: { products: Product[] }) {
  const parentRef = useRef<HTMLDivElement>(null);
  
  const rowVirtualizer = useVirtualizer({
    count: Math.ceil(products.length / 4),
    getScrollElement: () => parentRef.current,
    estimateSize: () => 350,
    overscan: 2,
  });

  return (
    <div ref={parentRef} className="h-[800px] overflow-auto">
      <div
        style={{
          height: `${rowVirtualizer.getTotalSize()}px`,
          position: 'relative',
        }}
      >
        {rowVirtualizer.getVirtualItems().map((virtualRow) => (
          <div
            key={virtualRow.index}
            className="absolute top-0 left-0 w-full grid grid-cols-4 gap-4"
            style={{
              transform: `translateY(${virtualRow.start}px)`,
            }}
          >
            {products
              .slice(virtualRow.index * 4, (virtualRow.index + 1) * 4)
              .map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
          </div>
        ))}
      </div>
    </div>
  );
}
```

---

## 11. Quick Reference Summary

### 11.1 Pages Overview

| Module | Pages | Routes |
|--------|-------|--------|
| Home & Discovery | 4 | `/`, `/search`, `/categories`, `/category/[slug]` |
| Products | 3 | `/products`, `/product/[id]`, `/compare` |
| Platforms | 2 | `/platforms`, `/platform/[id]` |
| Brands | 2 | `/brands`, `/brand/[slug]` |
| Auth | 4 | `/login`, `/register`, `/forgot-password`, `/reset-password/[token]` |
| Dashboard | 7 | `/dashboard/*` |
| Admin | 6 | `/admin/*` |
| Static | 4 | `/about`, `/contact`, `/privacy`, `/terms`, `/faq` |
| **Total** | **31** | - |

### 11.2 Key Technologies

- **Framework**: Next.js 14+ (App Router)
- **Styling**: Tailwind CSS + ShadCN UI
- **State**: TanStack Query + Zustand
- **Forms**: React Hook Form + Zod
- **i18n**: next-intl
- **Charts**: Recharts

### 11.3 Implementation Priority

| Priority | Features |
|----------|----------|
| **P0 - Critical** | Home, Search, Product Detail, Auth |
| **P1 - High** | Compare, Categories, Filters |
| **P2 - Medium** | Dashboard, Alerts, Notifications |
| **P3 - Low** | Admin, Analytics, Advanced Features |

---

**Document Complete**

*This architecture document provides a comprehensive blueprint for implementing the ShopWise Pakistan frontend. Follow the sections in order for optimal development workflow.*

---

**Last Updated:** December 4, 2025  
**Version:** 1.0.0  
**Authors:** ShopWise Development Team
