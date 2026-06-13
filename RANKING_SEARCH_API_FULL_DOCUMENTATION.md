# RANKING_SEARCH_API_FULL_DOCUMENTATION

## Table of Contents

1. [System Overview](#1-system-overview)
2. [Complete Request Flow (Step-by-Step)](#2-complete-request-flow-step-by-step)
3. [Architecture and Design Decisions](#3-architecture-and-design-decisions)
4. [Ranking Logic (Core of System)](#4-ranking-logic-core-of-system)
5. [Mathematical Model and Algorithms](#5-mathematical-model-and-algorithms)
6. [Code-to-Math Mapping](#6-code-to-math-mapping)
7. [Data Flow Pipeline](#7-data-flow-pipeline)
8. [Edge Cases and Error Handling](#8-edge-cases-and-error-handling)
9. [Performance and Scalability](#9-performance-and-scalability)
10. [Limitations](#10-limitations)
11. [Possible Improvements](#11-possible-improvements)
12. [Viva Questions and Answers](#12-viva-questions-and-answers)
13. [Verified Implementation Scope and Assumptions](#13-verified-implementation-scope-and-assumptions)

---

## 1. System Overview

### 1.1 Purpose of the Ranking Search API

The Ranking Search API provides ranked product search results for multi-platform e-commerce data. Instead of returning products only by text match or one-field sorting, it computes a composite decision score per product using Multiple Criteria Decision Making (MCDM), specifically TOPSIS, with flexible weight strategies (default, custom, CRITIC).

Main endpoint:

- `POST /api/v1/ranking/search`

Implemented across:

- `src/api/routes/v1/ranking.routes.js`
- `src/api/controllers/ranking.controller.js`
- `src/services/ranking/ranking.service.js`
- `src/repositories/product.repository.js`
- `src/services/weights.service.js`
- `src/utils/topsis.js`
- `src/services/explanation.service.js`

### 1.2 Problem It Solves

Single-criterion ranking is usually misleading in e-commerce. For example:

- Lowest price may have poor trust and weak quality signals.
- Highest rating may be expensive and slow to deliver.
- High review count may be old or less available.

The API solves this by combining conflicting criteria into one defensible score.

### 1.3 Why Ranking Is Needed Beyond Filtering and Sorting

Filtering narrows the candidate set, but does not optimize across trade-offs.

Sorting by one field (price, rating, review count) is fragile when business objectives are multi-dimensional.

Ranking with TOPSIS supports:

- Cost and benefit criteria in one model.
- Transparent weighting policies.
- Explainable output (reason tags from ExplanationService).

### 1.4 Real-World Analogy

This works like a hiring shortlist:

- Criteria: salary expectation (cost), experience (benefit), reliability (benefit), availability (benefit).
- Best candidate is not just "lowest salary" or "highest experience".
- Best candidate is closest to the ideal profile and farthest from the worst profile.

That is exactly TOPSIS logic.

---

## 2. Complete Request Flow (Step-by-Step)

This section traces one request from HTTP entry to response.

### Step 0: App-Level Mounting and Middleware

Files:

- `src/app.js`
- `src/api/routes/index.js`
- `src/api/routes/v1/index.js`

Flow:

1. `app.use('/api', routes)` mounts API root.
2. `routes/index.js` mounts v1 at `/v1`.
3. `routes/v1/index.js` mounts ranking router at `/ranking`.
4. Final path: `/api/v1/ranking/search`.

Why this step exists:

- Versioned routing keeps APIs backward-compatible.
- Centralized middleware (helmet, cors, sanitize, compression, global error handler) applies consistently.

### Step 1: Route Entry

File and function:

- `src/api/routes/v1/ranking.routes.js`
- `router.post('/search', validate(rankingSearchSchema), rankingController.rankSearch.bind(rankingController))`

What transformation happens:

- Request first passes Joi validation middleware.
- If valid, control reaches controller.

Why this step exists:

- Guarantees structural correctness before business logic.

### Step 2: Validation and Sanitization

Files and functions:

- `src/api/validations/ranking.validation.js`
- `src/api/middlewares/validate.middleware.js`

What is validated:

- `body.query` required, non-empty string.
- `limit` integer in `[1, 200]`.
- `weightMethod` in `{default, custom, critic}`.
- `weights` required when `weightMethod=custom`.
- Filter constraints (`priceMin <= priceMax`, `ratingMin <= ratingMax`, ObjectId patterns, enums).

What transformation happens:

- Unknown fields are stripped for validated nodes.
- Sanitized values are written back to `req.body`.

Why this step exists:

- Prevent invalid numeric or structural states from entering ranking math.
- Keeps algorithmic behavior deterministic.

### Step 3: Controller Delegation

File and function:

- `src/api/controllers/ranking.controller.js`
- `RankingController.rankSearch(req, res, next)`

What transformation happens:

- Calls `this.rankingService.rankSearch(req.body)`.
- Wraps service output into standardized success response:
  - `success`
  - `message`
  - `data.products`
  - `meta`
  - `pagination`

Why this step exists:

- Controller remains thin (transport and response formatting only).
- Keeps business logic out of HTTP layer.

### Step 4: Service Orchestration (Core Pipeline)

File and function:

- `src/services/ranking/ranking.service.js`
- `RankingService.rankSearch(payload)`

What transformation happens:

1. Extracts query, filters, sorting, limit, weight config.
2. Applies hard cap: `safeLimit = min(limit or 150, 200)`.
3. Normalizes filter aliases via `_normalizeFilters` (maps `priceMin/priceMax` into `minPrice/maxPrice` when needed).
4. Fetches candidates through repository search.
5. Ensures each product has complete criteria via `_ensureComputedScores`.
6. Builds decision matrix via `_buildDecisionMatrix`.
7. Resolves weights via `_resolveWeights`:
   - default
   - custom normalized
   - CRITIC computed
8. Converts weights object to ordered array via `WeightsService.toArray`.
9. Runs TOPSIS and gets `scores`.
10. Builds explanation baseline averages and per-product tags.
11. Enriches output with value metrics, score, rank, selected product fields.
12. Sorts by score descending and assigns `rank`.
13. Returns products + metadata + pagination summary.

Why this step exists:

- Central orchestration point enforces one canonical ranking workflow.

### Step 5: Database Query Execution

File and function:

- `src/repositories/product.repository.js`
- `ProductRepository.search(searchQuery, filters, options)`

What transformation happens:

- Builds Mongo query:
  - `$text: { $search: searchQuery }`
  - optional filters for category, brand, platform, rating, price, review count, condition, availability.
- Builds sort object based on requested field.
- Performs `Product.find(query, projection)` with:
  - populates (`platform_id`, `category_id`)
  - pagination (`skip`, `limit`)
  - lean objects

Why this step exists:

- Encapsulates DB-specific logic and keeps service focused on ranking orchestration.

### Step 6: Criteria Extraction and Fallback Computation

File and functions:

- `src/services/ranking/ranking.service.js`
- `_ensureComputedScores`, `_computeTotalCost`, `_computeQualityIndex`, `_computeTrust`, `_computeConvenience`, `_parseDeliveryDays`

What transformation happens:

- If product already has all four `computed_scores`, use them.
- Otherwise compute online fallback values from raw product fields.

Why this step exists:

- Ensures ranking can run even if precompute job was missed or stale.

### Step 7: Weight Resolution

File and functions:

- `src/services/ranking/ranking.service.js` `_resolveWeights`
- `src/services/weights.service.js` `getDefaultWeights`, `normalizeCustomWeights`, `calculateCriticWeights`

What transformation happens:

- Produces final normalized weight vector aligned to fixed criteria order.

Why this step exists:

- Separates policy (weight strategy) from scoring (TOPSIS).

### Step 8: TOPSIS Score Computation

File and function:

- `src/utils/topsis.js` `topsis(matrix, weights, criteriaTypes)`

What transformation happens:

1. Vector normalization
2. Weighting
3. Ideal best/worst selection (cost vs benefit aware)
4. Euclidean distances
5. Closeness coefficient `score`

Why this step exists:

- Converts multi-criteria matrix into one scalar ranking score per product.

### Step 9: Explanation Layer

File and functions:

- `src/services/explanation.service.js`
- `calculateBatchAverages`, `buildExplanation`

What transformation happens:

- Computes batch averages for criteria.
- Produces deterministic human-readable tags:
  - "Cheaper than average"
  - "High quality"
  - etc.

Why this step exists:

- Ranking becomes defendable and interpretable for users and evaluators.

### Step 10: Error Path

Files and functions:

- `src/api/middlewares/error-handler.middleware.js`
- `src/errors/custom-errors.js`
- `src/constants/error-codes.js`

What transformation happens:

- Exceptions become unified JSON errors with:
  - `success: false`
  - `message`
  - `error.code`
  - `error.type`
  - optional validation `error.details`

Why this step exists:

- Stable error contract for clients and debugging.

---

## 3. Architecture and Design Decisions

### 3.1 Chosen Architecture

The implementation follows a layered modular backend pattern:

- Route layer: endpoint declaration and middleware chaining.
- Controller layer: request/response orchestration.
- Service layer: business logic and algorithm pipeline.
- Repository layer: persistence and query abstraction.
- Utility layer: reusable mathematical primitives (TOPSIS).

### 3.2 Why Controller, Service, and Repository Are Separated

Controller responsibilities:

- HTTP concerns only.
- no ranking math, no direct DB operations.

Service responsibilities:

- ranking orchestration and domain-specific transformations.

Repository responsibilities:

- MongoDB query construction, filtering, sorting, population.

Benefits:

- Scalability: independent expansion of query logic and ranking logic.
- Maintainability: low coupling, easier refactors.
- Testability: each layer can be unit-tested in isolation.

### 3.3 Why Utilities and Subservices Are Split

`WeightsService`, `ExplanationService`, and `topsis.js` are decoupled from `RankingService`.

Benefits:

- Weight strategies can evolve independently.
- Explanation policy can change without touching ranking math.
- TOPSIS utility can be reused in other decision modules.

### 3.4 Alternative Designs Considered

Alternative A: Monolithic controller

- All logic in controller.
- Rejected due to poor testability and maintainability.

Alternative B: DB-side aggregation scoring only

- Could compute weighted sum inside Mongo pipeline.
- Rejected because TOPSIS (ideal best/worst distances) is more complex and less transparent in pure aggregation.

Alternative C: Only weighted sum model

- Simpler but less robust for conflicting criteria and scale differences.

Alternative D: ML ranker only

- Strong long-term path but needs labeled data, retraining, drift monitoring, and explainability guardrails.

Current design was chosen for deterministic behavior, explainability, and implementation feasibility in an academic timeline.

---

## 4. Ranking Logic (Core of System)

### 4.1 Criteria Used

Current criteria order (fixed across code):

1. `totalCost` (cost criterion, minimize)
2. `qualityIndex` (benefit criterion, maximize)
3. `trust` (benefit criterion, maximize)
4. `convenience` (benefit criterion, maximize)

Defined by:

- `CRITERIA_KEYS` in `src/services/weights.service.js`
- `CRITERIA_TYPES` in `src/services/ranking/ranking.service.js`

### 4.2 Why Each Criterion Is Included

`totalCost`

- Captures effective purchase burden.
- Includes price and shipping.
- Strongly impacts affordability and user conversion.

`qualityIndex`

- Combines rating quality, review volume signal, sentiment proxy.
- Reduces over-reliance on any single quality indicator.

`trust`

- Uses review depth, condition signal, sentiment, platform trust proxy.
- Mitigates risk from potentially low-reliability listings.

`convenience`

- Uses delivery speed and stock status.
- Captures operational friction from the buyer perspective.

### 4.3 Formula-Level Impact

`totalCost` formula:

$$
\text{totalCost} = (\text{sale\_price} \text{ if present else } \text{price}) + (\text{shipping\_cost} \text{ if present else } 0)
$$

Impact: lower values improve ranking (cost criterion).

`qualityIndex` formula:

$$
\text{qualityIndex} = \left(\frac{\text{average\_rating}}{5}\right)0.5 + \left(\frac{\log(\text{review\_count}+1)}{10}\right)0.2 + \left(\frac{\text{positive\_percent}}{100}\right)0.3
$$

Impact: rewards better ratings, larger review evidence, better sentiment.

`trust` formula:

$$
\text{trust} = \min\left(\frac{\text{review\_count}}{100},1\right)0.4 + \text{conditionSignal}0.2 + \left(\frac{\text{positive\_percent}}{100}\right)0.2 + \text{platformTrust}0.2
$$

Impact: stronger reliability signals increase ranking confidence.

`convenience` formula:

$$
\text{convenience} = \left(\frac{1}{\text{deliveryDays}}\right)0.6 + \text{stockSignal}0.4
$$

Impact: faster delivery and in-stock condition increase utility.

### 4.4 Weight Strategy Options

`default`

- Static policy: `{totalCost: 0.4, qualityIndex: 0.3, trust: 0.2, convenience: 0.1}`.

`custom`

- Client-provided weights normalized to sum 1.

`critic`

- Objective data-driven weights computed from candidate matrix variance and correlation structure.

---

## 5. Mathematical Model and Algorithms

### 5.1 TOPSIS Definition

TOPSIS (Technique for Order Preference by Similarity to Ideal Solution) ranks alternatives by geometric closeness:

- close to positive ideal solution (best possible values)
- far from negative ideal solution (worst possible values)

### 5.2 Why TOPSIS Was Chosen

Advantages in this implementation:

- Handles mixed cost and benefit criteria naturally.
- Works with normalized weighted multi-criteria vectors.
- Produces interpretable scalar score in `[0,1]`.
- Computationally light for candidate caps like 200.

Comparison with alternatives:

Weighted Sum Model (WSM)

- Simpler, but sensitive to scale mismatch and less geometric interpretation.

AHP

- Strong in pairwise preference elicitation, but heavy for per-request runtime weighting and less suitable for dynamic candidate matrices.

Simple sorting

- One-dimensional; cannot resolve realistic trade-offs.

### 5.3 TOPSIS Full Mathematical Steps

Assume decision matrix $X \in \mathbb{R}^{m \times n}$ with $m$ products and $n=4$ criteria.

#### Step 1: Decision Matrix

$$
X = [x_{ij}], \quad i=1..m,\ j=1..n
$$

Each row is one product, each column one criterion in fixed order.

#### Step 2: Vector Normalization

$$
r_{ij} = \frac{x_{ij}}{\sqrt{\sum_{i=1}^{m}x_{ij}^2}}
$$

Why needed:

- criteria units differ (PKR vs normalized quality/trust signals).
- prevents high-magnitude columns from dominating by unit scale.

#### Step 3: Weighted Normalized Matrix

$$
v_{ij} = w_j r_{ij}, \quad \sum_j w_j = 1
$$

Weights encode decision policy or objective importance.

#### Step 4: Positive and Negative Ideal Solutions

For each criterion $j$:

- if benefit criterion:
  - $A_j^+ = \max_i v_{ij}$
  - $A_j^- = \min_i v_{ij}$
- if cost criterion:
  - $A_j^+ = \min_i v_{ij}$
  - $A_j^- = \max_i v_{ij}$

#### Step 5: Euclidean Distances

$$
d_i^+ = \sqrt{\sum_{j=1}^{n}(v_{ij}-A_j^+)^2}
$$

$$
d_i^- = \sqrt{\sum_{j=1}^{n}(v_{ij}-A_j^-)^2}
$$

#### Step 6: Closeness Coefficient (Final Score)

$$
S_i = \frac{d_i^-}{d_i^+ + d_i^-}
$$

Higher $S_i$ means better ranking position.

### 5.4 CRITIC Weighting Method (Implemented Option)

CRITIC (Criteria Importance Through Intercriteria Correlation) computes objective weights from data.

For each criterion $j$:

1. compute standard deviation $\sigma_j$
2. compute correlations $r_{jk}$ with every criterion $k$
3. information measure:

$$
C_j = \sigma_j \sum_{k \neq j}(1-r_{jk})
$$

4. normalize:

$$
w_j = \frac{C_j}{\sum_j C_j}
$$

Interpretation:

- high variance + low redundancy => higher weight.

### 5.5 Worked TOPSIS Example (Small Numeric Walkthrough)

Use 3 products with 4 criteria:

- criteria order: `[totalCost, qualityIndex, trust, convenience]`
- criteria types: `[cost, benefit, benefit, benefit]`
- default weights: `[0.4, 0.3, 0.2, 0.1]`

Raw matrix $X$:

| Product | totalCost | qualityIndex | trust | convenience |
|---|---:|---:|---:|---:|
| P1 | 100000 | 0.70 | 0.60 | 0.45 |
| P2 | 120000 | 0.85 | 0.80 | 0.35 |
| P3 | 90000  | 0.65 | 0.55 | 0.60 |

Step A: normalize each column (vector normalization)

Approximate normalized matrix $R$:

| Product | cost | quality | trust | convenience |
|---|---:|---:|---:|---:|
| P1 | 0.5547 | 0.5477 | 0.5257 | 0.5436 |
| P2 | 0.6656 | 0.6655 | 0.7009 | 0.4229 |
| P3 | 0.4992 | 0.5086 | 0.4818 | 0.7250 |

Step B: multiply by weights to get $V$

| Product | cost*0.4 | quality*0.3 | trust*0.2 | convenience*0.1 |
|---|---:|---:|---:|---:|
| P1 | 0.2219 | 0.1643 | 0.1051 | 0.0544 |
| P2 | 0.2662 | 0.1997 | 0.1402 | 0.0423 |
| P3 | 0.1997 | 0.1526 | 0.0964 | 0.0725 |

Step C: ideal best/worst

- best (cost min, benefits max):
  - $A^+ = [0.1997, 0.1997, 0.1402, 0.0725]$
- worst (cost max, benefits min):
  - $A^- = [0.2662, 0.1526, 0.0964, 0.0423]$

Step D: distances and scores

- P1: $d^+ \approx 0.0575$, $d^- \approx 0.0482$, $S \approx 0.4558$
- P2: $d^+ \approx 0.0730$, $d^- \approx 0.0643$, $S \approx 0.4683$
- P3: $d^+ \approx 0.0643$, $d^- \approx 0.0730$, $S \approx 0.5317$

Final ranking:

1. P3 (0.5317)
2. P2 (0.4683)
3. P1 (0.4558)

This demonstrates how low cost and high convenience can compensate for lower trust/quality when weighted jointly.

---

## 6. Code-to-Math Mapping

### 6.1 Matrix Construction

Math concept:

$$
X=[x_{ij}]
$$

Code mapping:

- `RankingService._buildDecisionMatrix(products)` in `src/services/ranking/ranking.service.js`
- row format: `[totalCost, qualityIndex, trust, convenience]`

### 6.2 Weight Vector

Math concept:

$$
\mathbf{w}=[w_1,w_2,w_3,w_4], \sum w_j = 1
$$

Code mapping:

- `WeightsService.getDefaultWeights()`
- `WeightsService.normalizeCustomWeights(weights)`
- `WeightsService.calculateCriticWeights(matrix)`
- `WeightsService.toArray(weights)`

### 6.3 TOPSIS Step Mapping

Normalization:

- math: $r_{ij} = x_{ij}/\sqrt{\sum_i x_{ij}^2}$
- code: Step 1 loop in `topsis()` in `src/utils/topsis.js` (`denom`, then `normalized[i][j]`)

Weighting:

- math: $v_{ij} = w_j r_{ij}$
- code: Step 2 loop in `topsis()` (`weighted[i][j] = normalized[i][j] * weights[j]`)

Ideal solutions:

- math: $A^+, A^-$ by cost/benefit type
- code: Step 3 in `topsis()` with `criteriaTypes[j]`

Distances:

- math: Euclidean $d_i^+, d_i^-$
- code: Step 4 in `topsis()` computing `dPlus[i]`, `dMinus[i]`

Closeness coefficient:

- math: $S_i = d_i^-/(d_i^+ + d_i^-)$
- code: Step 5 in `topsis()` computing `scores[i]`

### 6.4 CRITIC Mapping

Means and std:

- code: `calculateCriticWeights()` computes column means and standard deviations.

Correlation matrix:

- code: nested loops compute Pearson correlation `corr[j][k]`.

Information measure:

- code: `C[j] = std[j] * sumConflict` where `sumConflict = sum(1 - corr[j][k])`.

Normalization:

- code: `out[key] = C[j] / sumC`.

### 6.5 Explainability Mapping

Math concept:

- relative deviation against batch mean.

Code mapping:

- `ExplanationService.calculateBatchAverages(products)`
- `ExplanationService._explainRelativeCost(value, avg)`
- `ExplanationService._explainRelativeBenefit(label, value, avg)`

Threshold used:

- approximately +/-10 percent from batch average.

---

## 7. Data Flow Pipeline

### 7.1 End-to-End Pipeline

```text
Client Request
  -> Joi Validation + Sanitization
  -> Controller Delegation
  -> Repository Search (text + filters + pre-sort + limit)
  -> Ensure computed_scores (precomputed or on-the-fly fallback)
  -> Build decision matrix
  -> Resolve weights (default/custom/CRITIC)
  -> TOPSIS scoring
  -> Explanation tag generation
  -> Sort by score desc + assign rank
  -> Unified API response
```

### 7.2 Transformation Stages

Raw input:

- query string
- optional filters
- optional sorting
- optional weights

Intermediate representations:

- Mongo query object
- candidate product array
- enriched products with `computed_scores`
- decision matrix `m x 4`
- weight vector length `4`
- score vector length `m`

Output representation:

- ranked products with:
  - score
  - rank
  - computed_scores
  - explanation tags
- metadata for query context and frontend controls

---

## 8. Edge Cases and Error Handling

### 8.1 Input Validation Cases

Case: missing query

- handled by Joi + service guard
- returns `ValidationError` with error details

Case: `limit > 200`

- blocked by Joi schema max 200

Case: invalid `weightMethod`

- blocked by Joi (`default|custom|critic`)
- service also has defensive validation in `_resolveWeights`

Case: invalid ObjectId in `platformIds`/`brandId`

- schema and repository checks filter invalid ids

### 8.2 Numeric Stability Cases

Case: empty matrix

- `topsis()` returns empty arrays safely

Case: zero denominator in normalization

- `EPSILON = 1e-12` avoids division by zero

Case: all custom weights zero

- `normalizeCustomWeights` falls back to default weights

Case: CRITIC with constant columns

- standard deviation becomes zero
- correlation guarded
- if total information `sumC` near zero, fallback to default weights

### 8.3 Data Quality Cases

Case: missing `computed_scores`

- ranking service computes fallback scores online

Case: unknown `positive_percent` marker

- if `positive_percent === -1`, treated as 50 (neutral) in ranking service and compute script

Case: missing/ambiguous `delivery_time`

- fallback delivery days defaults applied (`7` days when unknown)

Case: missing platform trust

- ranking service fallback to `process.env.DEFAULT_PLATFORM_TRUST_SCORE || 0.5`

### 8.4 Error Response Consistency

Global middleware builds unified error payload with codes and types:

- file: `src/api/middlewares/error-handler.middleware.js`
- code map: `src/constants/error-codes.js`

### 8.5 Observability

Logging is present at route/controller/service/repository layers using Winston:

- file: `src/utils/logger.js`
- logs include query context and operational errors.

---

## 9. Performance and Scalability

### 9.1 Candidate Size Control

Hard limit is 200 products per request:

- validation max `200`
- service-side cap `MAX_PRODUCTS = 200`

This bounds CPU cost and latency.

### 9.2 Complexity Analysis

Let:

- $m$ = number of candidates (<=200)
- $n$ = number of criteria (=4)

TOPSIS runtime:

- normalization: $O(mn)$
- weighting: $O(mn)$
- ideal selection: $O(mn)$
- distances: $O(mn)$
- closeness: $O(m)$

Total TOPSIS: $O(mn)$, with $n=4$ effectively linear in $m$.

CRITIC runtime:

- means/std: $O(mn)$
- correlations: $O(n^2 m)$
- information measure: $O(n^2)$

With $n=4$, CRITIC is also practically linear in $m$.

Sorting ranked output:

- `ranked.sort(...)` gives $O(m \log m)$

Overall per request:

- DB search + $O(m \log m)$ CPU post-processing.

### 9.3 Database Cost Considerations

Repository search uses:

- `$text` search on indexed fields (`name`, `brand`, `description` text index in product model)
- optional scalar filters
- pagination and limit

Potential bottleneck:

- text search and sort cost can dominate for large collections if filters are broad.

### 9.4 Precomputation Strategy

Batch job script:

- `scripts/computeProductScores.js`
- configurable batching and concurrency
- incremental recompute using `updatedAt > computed_scores.lastComputedAt`

Why this helps:

- moves heavy feature engineering offline.
- keeps online ranking path lightweight.

### 9.5 Practical Scalability Notes

Current scale behavior is good for bounded candidate ranking. For much larger retrieval volumes, add:

- stronger candidate pre-selection
- async caching
- query-specific index tuning

---

## 10. Limitations

This section is intentionally explicit for academic defense.

### 10.1 Algorithmic Limitations

TOPSIS sensitivity to weights:

- changing weights can change ranking significantly.

Compensatory behavior:

- very strong score on one criterion can offset weak score on another.
- may not suit non-compensatory decision policies.

No uncertainty modeling:

- scores are deterministic and do not express confidence intervals.

### 10.2 Data Limitations

Quality depends on source quality:

- missing or noisy fields can distort computed criteria.

Current trust proxy limitations:

- platform trust is not modeled as a first-class schema field in `platform.model.js`.
- service falls back to env-based constants when not available.

### 10.3 Implementation Consistency Limitations

Observed consistency gaps in current code:

1. Platform trust default mismatch

- ranking fallback: `DEFAULT_PLATFORM_TRUST_SCORE || 0.5`
- precompute script fallback: `PLATFORM_TRUST_SCORE || 0.7`

2. Delivery parsing mismatch

- ranking service interprets `next day` as 2 days
- compute script interprets `next day` as 1 day

3. Workflow location ambiguity

- score workflow file exists at `.github/workflows/old/compute-scores.yml`.
- this path may or may not match expected CI conventions depending on repository policy.

4. Ranking tests not present in repository

- no `tests/**/*.test.js` files were found for ranking math or API integration.

### 10.4 Retrieval Scope Limitation

Ranking is performed only on top retrieved candidates (max 200), not entire corpus.

Implication:

- quality of ranking depends on quality of initial retrieval and pre-sort.

---

## 11. Possible Improvements

### 11.1 Mathematical and Ranking Enhancements

- Add robust normalization options (min-max, robust scaling) and compare sensitivity.
- Add non-compensatory outranking mode for strict constraints.
- Introduce uncertainty-aware scoring for sparse products.

### 11.2 Data and Feature Engineering Enhancements

- Add explicit `trust_score` in platform schema and maintain offline.
- Harmonize fallback constants across batch and runtime computations.
- Introduce freshness and seller reliability as additional criteria.

### 11.3 System and Performance Enhancements

- Add Redis cache for repeated ranking queries.
- Add retrieval-stage candidate generation tuning.
- Add asynchronous precompute observability and health alerts.

### 11.4 Product and Personalization Enhancements

- user-specific adaptive weights from behavior history.
- personalized reranking layer after baseline TOPSIS.
- ML learning-to-rank as optional second-stage ranker.

### 11.5 Testing and Quality Enhancements

- Unit tests for `topsis.js` and `weights.service.js`.
- Integration tests for `/api/v1/ranking/search`.
- Snapshot tests for explanation tags.
- Property-based tests for numeric stability and monotonicity.

---

## 12. Viva Questions and Answers

### Q1. Why did you use ranking instead of just sort by price?

Because user utility is multi-dimensional. Price-only sorting ignores quality, trust, and convenience. TOPSIS combines all relevant criteria in one formal decision score.

### Q2. Why TOPSIS and not weighted sum only?

TOPSIS models proximity to ideal and anti-ideal alternatives and handles cost/benefit criteria explicitly. Weighted sum does not give the same geometric interpretation and can be less robust when criteria conflict.

### Q3. Why normalization is mandatory?

Criteria units differ (PKR vs bounded [0,1] indicators). Without normalization, large-scale features dominate numerically regardless of real importance.

### Q4. How does the API handle custom weights that do not sum to 1?

`normalizeCustomWeights()` rescales them to sum to 1. If all are zero, it falls back to default weights.

### Q5. What is CRITIC and why included?

CRITIC is objective weighting based on variance and inter-criterion conflict. It reduces manual bias and adapts weights to the current candidate set.

### Q6. Does CRITIC replace TOPSIS?

No. CRITIC computes weights only. TOPSIS uses those weights to compute final ranking.

### Q7. How are cost and benefit criteria handled?

Via `CRITERIA_TYPES` in ranking service and Step 3 of TOPSIS:

- cost criterion ideal best is minimum
- benefit criterion ideal best is maximum

### Q8. What happens if no products match the query?

Repository returns empty list, decision matrix is empty, `topsis()` returns empty score arrays, and API returns empty ranked products safely.

### Q9. How is division by zero prevented?

`EPSILON` guard (`1e-12`) is used in normalization and score denominator checks.

### Q10. Why cap request size at 200 products?

To bound latency and CPU usage and maintain stable SLA for online ranking.

### Q11. Why precompute criteria if service can compute fallback online?

Precompute is for speed and consistency at scale. Online fallback guarantees resilience when precompute is missing or stale.

### Q12. What are the biggest current risks?

- data quality dependence
- missing ranking tests
- small consistency mismatches between batch and runtime fallback logic

### Q13. Why is explanation service important academically?

It converts black-box numeric results into deterministic, human-readable reasons. This improves trust and makes defense easier.

### Q14. Why not move entire ranking into database aggregation?

Complex TOPSIS steps and maintainability are better handled in application code. This also keeps math code explicit and testable.

### Q15. Why not use ML directly?

ML requires labeled data, retraining pipelines, drift monitoring, and explainability controls. Current method is deterministic, transparent, and deployable with limited supervision data.

### Q16. How do filters interact with ranking?

Filters reduce candidates first. Ranking is then applied only to the filtered candidate set.

### Q17. How do sorting and ranking interact?

Sort order is applied in repository retrieval before limiting candidates. TOPSIS then reranks that candidate set by score.

### Q18. Why use `lean()` in repository results?

For lower overhead plain objects, which is beneficial for read-heavy ranking flows.

### Q19. How do you defend CRITIC mathematically?

CRITIC increases weight when criterion has high standard deviation (discrimination power) and low correlation with others (non-redundancy), through:

$$
C_j = \sigma_j \sum_{k\ne j}(1-r_{jk}), \quad w_j = C_j/\sum C_j
$$

### Q20. What is your next production-hardening step?

Add unit/integration tests for ranking math and endpoint behavior, then standardize fallback constants and delivery parsing across batch and runtime paths.

---

## 13. Verified Implementation Scope and Assumptions

### 13.1 What Was Verified Directly in Code

Verified from source files:

- route chain and endpoint wiring
- Joi validation schema and middleware behavior
- ranking service orchestration and helper methods
- product repository search logic and sort handling
- TOPSIS implementation details
- CRITIC implementation details
- explanation generation logic
- global error handling contract
- precompute script behavior
- model indexes and `computed_scores` schema

### 13.2 Explicit Assumptions (Declared)

Assumption A:

- Workflow execution for `.github/workflows/old/compute-scores.yml` depends on repository CI policy; location suggests possible operational ambiguity.

Assumption B:

- Existing production database may contain fields not currently present in schema definitions; this document only claims behavior confirmed in the current checked-in code.

### 13.3 Non-Claims

This document does not claim:

- measured production latency values (no benchmark run in this task)
- empirical relevance quality metrics (NDCG/MAP/etc.)
- ML superiority claims

It focuses on architecture, algorithm, implementation, and defensibility of the current codebase.

---

## Appendix A: API Contract Snapshot

### Request

```json
{
  "query": "laptop",
  "filters": {
    "priceMin": 50000,
    "priceMax": 200000,
    "ratingMin": 3.5,
    "reviewCountMin": 10,
    "platformIds": ["67f0f2caebf34a31bc6518b2"],
    "availability": "in_stock",
    "condition": "new"
  },
  "sorting": {
    "field": "relevance",
    "order": "desc"
  },
  "weightMethod": "critic",
  "limit": 150
}
```

### Success Response Shape

```json
{
  "success": true,
  "message": "Products ranked successfully",
  "data": {
    "products": [
      {
        "id": "...",
        "name": "...",
        "score": 0.73,
        "rank": 1,
        "computed_scores": {
          "totalCost": 120000,
          "qualityIndex": 0.78,
          "trust": 0.66,
          "convenience": 0.42
        },
        "valueScore": 0.0000065,
        "confidence": 0.84,
        "explanation": ["Cheaper than average", "High quality"],
        "platform_id": "...",
        "platform_name": "..."
      }
    ]
  },
  "meta": {
    "query": "laptop",
    "weightMethod": "critic",
    "weights": {
      "totalCost": 0.31,
      "qualityIndex": 0.29,
      "trust": 0.24,
      "convenience": 0.16
    },
    "criteria": ["totalCost", "qualityIndex", "trust", "convenience"],
    "total": 150
  },
  "pagination": {
    "limit": 150,
    "total": 150
  }
}
```

### Error Response Shape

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
