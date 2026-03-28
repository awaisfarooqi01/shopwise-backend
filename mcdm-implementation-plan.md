# MCDM Ranking Engine Implementation Plan

This document outlines the step-by-step implementation plan for the ShopWise Multi-Criteria Decision Making (MCDM) Ranking Engine, based on the requirements defined in `docs/MCDM-ranking-engine.md`.

## Phase 1: Database Model & Index Updates

**Goal:** Prepare the database to store precomputed MCDM criteria fields for fast retrieval.

- **Tasks:**
  1. Update the `Product` Mongoose model (`src/models/product.model.js`).
  2. Add the `computed_scores` sub-document:
     ```javascript
     computed_scores: {
       totalCost: Number,
       qualityIndex: Number,
       trust: Number,
       convenience: Number,
       lastComputedAt: Date
     }
     ```
  3. Add appropriate indexes for performance:
     - `{ "computed_scores.qualityIndex": -1 }`
     - `{ "computed_scores.totalCost": 1 }`
  4. Run validation to ensure the schema updates do not break existing operations.

## Phase 2: Precomputation System (Batch Processing)

**Goal:** Develop the engine that computes the raw data components for the ranking formula.

- **Tasks:**
  1. Create a script at `scripts/computeProductScores.js`.
  2. Implement the mathematical logic for the four main criteria:
     - `totalCost = (sale_price || price) + (shipping_cost || 0)`
     - `qualityIndex = (average_rating / 5) * 0.5 + (log(review_count + 1) / 10) * 0.2 + (positive_percent / 100) * 0.3`
     - `trust = min(review_count / 100, 1) * 0.4 + (condition === "new" ? 1 : 0.6) * 0.2 + (positive_percent / 100) * 0.2 + platformTrustScore * 0.2`
     - `convenience = (1 / deliveryDays) * 0.6 + (availability === "in stock" ? 1 : 0.5) * 0.4`
  3. Ensure batch processing (e.g., limit to 200–500 records at a time) to prevent memory issues.
  4. Create a daily automated cron job using GitHub actions: `.github/workflows/compute-scores.yml`.

## Phase 3: Core MCDM Algorithms (CRITIC & TOPSIS)

**Goal:** Implement the mathematical decision-making formulas.

- **Tasks:**
  1. **Weight Generation (`src/services/weights.service.js`):**
     - Implement the default weight mapping.
     - Implement user-weight normalization (for manual slider input).
     - Implement objective CRITIC method (Standard Deviation, Correlation Matrix, Information Measure, Normalize).
  2. **TOPSIS Algorithm (`src/utils/topsis.js`):**
     - Implement Vector Normalization.
     - Apply Weights to the Matrix.
     - Determine Positive-Ideal and Negative-Ideal Solutions (Cost vs. Benefit criteria).
     - Calculate Euclidean distance to Ideal Solutions.
     - Calculate closeness coefficient (Final Score).

## Phase 4: The Explanation Engine

**Goal:** Make the results interpretable by end-users.

- **Tasks:**
  1. Create an `ExplanationService` or integrate it into the `RankingService`.
  2. Calculate standard averages for the current product batch.
  3. Formulate readable string explanations (e.g., "Cheaper than average", "High trust rating") by comparing individual product stats against the batch averages.

## Phase 5: API Layer & Controller Integration

**Goal:** Expose the complete flow through an API endpoint.

- **Tasks:**
  1. **Validation (`src/api/validations/ranking.validation.js`):**
     - Add Joi validation for custom `weights` and the `weightMethod` (default, custom, critic).
  2. **Controller (`src/api/controllers/ranking.controller.js`):**
     - Implement endpoint `POST /api/v1/ranking/search`.
     - Parse search query, filters, and weight preferences limits logic.
  3. **Service Layer (`src/services/ranking.service.js`):**
     - Fetch max **200** products strictly to maintain request speed.
     - Inject attributes into the Weights Service & TOPSIS algorithm.
     - Append the explanation logic to the output payload.
     - Sort products descending by TOPSIS `score`.
  4. **Routing (`src/api/routes/ranking.routes.js`):**
     - Hook up the controller, inject validation middleware.
     - Ensure global error handling applies correctly.

## Phase 6: Testing & Optimization

**Goal:** Guarantee system reliability and peak performance.

- **Tasks:**
  1. Write unit tests for mathematical accuracy of CRITIC & TOPSIS.
  2. Write integration tests for `POST /api/v1/ranking/search`.
  3. Stress test endpoint to ensure API response times are well within SLA limits, particularly around sorting 200 items in real-time.
  4. Verify that missing `computed_scores` are gracefully handled or mapped to 0 defaults.
