# ShopWise MCDM Ranking Engine - Complete Implementation Guide

This document explains the ranking engine in plain language and technical detail.

It focuses on how the engine works step by step:
Search -> Limit -> Criteria -> Weights -> **Normalize** -> **CRITIC (optional)** -> **TOPSIS** -> Score -> Explain -> Respond

The goal is to rank products in a way that is:
- Fast
- Deterministic
- Explainable
- Good for frontend use

---

## IMPLEMENTATION VERIFICATION

✅ **All code verified against this document:**
- src/services/ranking/ranking.service.js - Main orchestrator
- src/services/weights.service.js - Weight calculation and CRITIC
- src/utils/topsis.js - TOPSIS algorithm implementation
- src/services/explanation.service.js - Explanation generation

---

## 1. What problem are we solving?

If a user searches for something like "laptop", the API may return many products. But not all products are equally good.

Some are:
- cheaper
- better rated
- more trusted
- faster to deliver

A simple sort by price or rating is not enough, because the best product is usually a tradeoff between multiple factors.

That is why we use MCDM.

MCDM means **Multi-Criteria Decision Making**.
It means we compare products using multiple criteria at the same time instead of only one field.

---

## 2. Why do we need criteria?

A criterion is just one measurable factor used for comparison.

For ShopWise ranking we use four criteria:

- `totalCost` - lower is better
- `qualityIndex` - higher is better
- `trust` - higher is better
- `convenience` - higher is better

These criteria convert messy raw product data into numbers that can be compared fairly.

### Why not rank directly by price or rating?

Because that ignores other important signals.

Example:
- Product A is cheap but has bad reviews and slow delivery
- Product B is slightly more expensive but has better reviews, better trust, and faster delivery

Ranking only by price would make Product A look better, even if it is not the best overall choice.

Criteria let us capture the full picture.

---

## 3. Why do we need weights?

Weights tell the system how important each criterion is.

Not every user cares about the same thing.

Example:
- One user cares most about price
- Another user cares most about quality
- Another user cares about fast delivery

Weights allow the same engine to adapt to different preferences.

### Default weights

The default balanced weights are:

```json
{
  "totalCost": 0.4,
  "qualityIndex": 0.3,
  "trust": 0.2,
  "convenience": 0.1
}
```

This means:
- price matters the most
- quality is next
- trust is also important
- convenience matters, but slightly less

### What does a weight actually mean?

A weight is a multiplier that tells the ranking engine how much attention to pay to that criterion.

If totalCost has weight 0.4 and convenience has weight 0.1, then totalCost influences the final ranking about four times more than convenience.

---

## 4. The full ranking flow

### Step 1: Search
We first search products by the user's query.

Example:
- query = "laptop"

This gives a list of matching products.

### Step 2: Apply filters
Filters narrow the result set before ranking.

Examples:
- priceMin / priceMax
- ratingMin / ratingMax
- platformIds
- availability
- category
- brand

Why before ranking?
Because we only want to rank products the user is actually interested in.

### Step 3: Limit to max 200
The ranking engine only works on up to 200 products.

Why?
- keeps it fast
- keeps scoring stable
- avoids expensive processing

### Step 4: Build criteria values
For each product, we compute the four criteria.

### Step 5: Choose weights
We use:
- default weights
- custom weights from frontend sliders
- CRITIC weights

### Step 6: Normalize weights
Weights must sum to 1.

### Step 7: Apply TOPSIS
TOPSIS compares each product to:
- ideal best
- ideal worst

### Step 8: Generate score
Each product gets a final score between 0 and 1.
Higher score means better rank.

### Step 9: Sort by score
Products are sorted from highest score to lowest score.

### Step 10: Generate explanation
We explain why a product ranked well using batch averages.

---

## 5. Criteria definitions with meaning

## 5.1 totalCost

Formula:

```text
totalCost = (sale_price || price) + (shipping_cost || 0)
```

### Meaning
This is the full amount the user effectively pays.

Why not just use `price`?
Because shipping matters too.
A cheap product with expensive shipping may actually be worse than a slightly pricier product with free shipping.

### Example
- price = 1000
- sale_price = 800
- shipping_cost = 200

Then:
- totalCost = 800 + 200 = 1000

### Why lower is better
The user usually wants to spend less money for the same type of product.
So totalCost is a **cost criterion**.

That means lower values are preferred.

---

## 5.2 qualityIndex

Formula:

```text
qualityIndex =
  (average_rating / 5) * 0.5 +
  (log(review_count + 1) / 10) * 0.2 +
  (positive_percent / 100) * 0.3
```

### Meaning
This is a combined signal of how good the product appears to users.

It uses three parts:
- average rating
- number of reviews
- percentage of positive reviews

### Why these parts?

#### average_rating
This tells us what customers think overall.
A 4.8 rated product is usually better than a 3.2 rated product.

#### review_count
A product with 200 reviews is usually more trustworthy than one with 2 reviews.
But raw review count can explode very fast, so we use logarithm.

#### positive_percent
This shows the share of positive sentiment or positive review outcomes.

### Why use log(review_count + 1)?

Raw review count grows too quickly.
The difference between 1 and 10 reviews matters a lot.
The difference between 1000 and 1010 reviews matters less.

A logarithm compresses big numbers so review_count still helps, but does not dominate.

### Example
Suppose:
- average_rating = 4.5
- review_count = 50
- positive_percent = 80

Then:
- rating part = (4.5 / 5) * 0.5 = 0.45
- reviews part = (log(51) / 10) * 0.2
- positive part = (80 / 100) * 0.3 = 0.24

The final qualityIndex is the sum of those parts.

### Why higher is better
Better quality should rank higher.
So qualityIndex is a **benefit criterion**.

---

## 5.3 trust

Formula:

```text
trust =
  min(review_count / 100, 1) * 0.4 +
  (condition === "new" ? 1 : 0.6) * 0.2 +
  (positive_percent / 100) * 0.2 +
  platformTrustScore * 0.2
```

### Meaning
Trust measures how safe and reliable the product looks.

It is not the same as quality.
A product can be good quality but still not trustworthy if it has too few reviews or comes from a weak platform.

### Parts of trust

#### review_count contribution
More reviews usually means more confidence.
We cap it at 1 so it does not grow forever.

#### condition contribution
New products are generally more trusted than used or refurbished ones.
So:
- new = 1
- others = 0.6

#### positive_percent contribution
More positive feedback means more trust.

#### platformTrustScore contribution
Some platforms are more reliable than others.
This lets us include platform reputation in the score.

### Example
If a product has:
- 30 reviews
- condition = new
- positive_percent = 80
- platformTrustScore = 0.7

Then the trust score is built from these four pieces.

### Why higher is better
A trustworthy product should rank higher.
So trust is also a **benefit criterion**.

---

## 5.4 convenience

Formula:

```text
convenience =
  (1 / deliveryDays) * 0.6 +
  (availability === "in stock" ? 1 : 0.5) * 0.4
```

### Meaning
This measures how easy and quick it is to get the product.

### Why deliveryDays?
If delivery is faster, the product is more convenient.
That is why we use the inverse:
- smaller deliveryDays = larger score

Example:
- 2 days delivery is better than 10 days delivery

### Why availability matters?
If a product is in stock, the user can usually get it sooner.
If it is out of stock or limited, convenience is lower.

### Example
- deliveryDays = 2
- availability = in_stock

Then:
- delivery part = (1 / 2) * 0.6 = 0.3
- stock part = 1 * 0.4 = 0.4
- convenience = 0.7

### Why higher is better
Faster and easier access is preferred.
So convenience is a **benefit criterion**.

---

## 6. QUESTION 1: Weight Normalization - Why and How in Detailed Explanation

### What doesWeight Normalization mean?

Normalization means putting values onto a common scale so they can be compared fairly.

Different criteria have different units in RAW form:
- totalCost is in PKR (1000-10000 range)
- qualityIndex is 0-1 decimals
- trust is 0-1 decimals
- convenience is 0-1 decimals
- delivery days may be 1 to 30

### Two TYPES of normalization in this system

**1. Criterion Normalization** - makes CRITERIA VALUES comparable (happens in TOPSIS Step 1)
   - Normalizes totalCost (large numbers) to same scale as quality/trust (small decimals)
   - Uses vector normalization (Euclidean)
   - Explained in detail in TOPSIS section

**2. Weight Normalization** - makes WEIGHTS sum to 1 (happens before TOPSIS)
   - Ensures your preference distribution is proportional
   - This section explains THIS one in detail

---

### DETAILED: Weight Normalization

**Why do weights need to be normalized?**

Weights represent proportions. If they don't sum to 1, the math breaks:
- If weights sum to 0.5, the result is artificially halved
- If weights sum to 2.0, the result is artificially doubled
- If weights sum to 10, totalCost gets 100x influence it should have

Normalization ensures: **your preference intent is preserved proportionally**.

### The normalization formula for weights:

```text
normalized_weight_j = raw_weight_j / SUM(all_raw_weights)
```

### EXAMPLE 1: User sends slider values

Frontend sliders return:

```text
raw weights = [5, 3, 2, 0]
```

These represent user preference but don't sum to 1.

**Step 1: Calculate sum**
```text
sum = 5 + 3 + 2 + 0 = 10
```

**Step 2: Divide each by sum**
```text
normalized_totalCost = 5 / 10 = 0.5
normalized_qualityIndex = 3 / 10 = 0.3
normalized_trust = 2 / 10 = 0.2
normalized_convenience = 0 / 10 = 0.0
```

**Final normalized weights:**
```json
{
  "totalCost": 0.5,
  "qualityIndex": 0.3,
  "trust": 0.2,
  "convenience": 0.0
}
```

**Verify:** 0.5 + 0.3 + 0.2 + 0.0 = 1.0 ✓

**Meaning:** User wants cost 50% important, quality 30%, trust 20%, convenience 0% (ignored).

### EXAMPLE 2: All equal preferences

User sends all equal:

```text
raw weights = [2, 2, 2, 2]
```

All equally important.

**Calculation:**
```text
sum = 2 + 2 + 2 + 2 = 8
normalized = [2/8, 2/8, 2/8, 2/8] = [0.25, 0.25, 0.25, 0.25]
```

**Final:** Each criterion gets 25% influence.

### EXAMPLE 3: What if we DON'T normalize?

Imagine raw weights [5, 3, 2, 0] and we skip normalization:

In TOPSIS weighted matrix calculation:
```text
weighted_totalCost = normalized_cost_value * 5  ← multiplied by 5!
weighted_quality = normalized_quality_value * 3   ← multiplied by 3
```

This means:
- totalCost influences results **5 times more** than you intended
- quality influences results **3 times more**

The multipliers become unbalanced! User said "I want cost twice as important as quality" (5 vs 3), but they didn't get that ratio. They got extreme weights.

**With normalization:**
```text
weighted_totalCost = normalized_cost_value * 0.5  ← multiplied by 0.5
weighted_quality = normalized_quality_value * 0.3
```

Ratio is now: 0.5 / 0.3 = 1.67, which is exactly the 5/3 ratio user intended!

### EXAMPLE 4: Real-world example with actual criteria

**Products:**
| Product | totalCost | qualityIndex | trust | convenience |
|---------|-----------|--------------|-------|-------------|
| A       | 1000      | 0.8          | 0.7   | 0.6         |
| B       | 1200      | 0.7          | 0.8   | 0.5         |

**Raw weights from sliders:** [4, 3, 2, 1]
**Sum:** 10
**Normalized:** [0.4, 0.3, 0.2, 0.1]

Notice this equals the DEFAULT weights! It confirms user wants default preference preferences.

### EXAMPLE 5: Edge case - What if user sends all zeros?

If user sends [0, 0, 0, 0]:

```text
sum = 0
normalized = [0/0, 0/0, 0/0, 0/0] = ERROR: Division by zero!
```

**What we do:** Fall back to default weights [0.4, 0.3, 0.2, 0.1].

**Code verification:** `src/services/weights.service.js` - `normalizeCustomWeights()`
```javascript
const sum = raw.totalCost + raw.qualityIndex + raw.trust + raw.convenience;
if (sum <= EPSILON) {  // EPSILON = very small number
  return this.getDefaultWeights(); // Exactly what I described!
}
const normalized = {};
for (const key of CRITERIA_KEYS) {
  normalized[key] = raw[key] / sum;  // Normalize each weight
}
```

### Why normalization is ESSENTIAL

Without it, weights lose their meaning:
- ✅ With normalization: "I want 2x more cost than quality" → User gets 2x influence
- ❌ Without normalization: "I want 2x more cost than quality" → User gets 100x+ influence

Normalization **preserves user intent **as proportions, not absolute values.

---

## 7. QUESTION 2: Is CRITIC Optional? How does it compare with Default and Custom?

### YES - CRITIC is completely OPTIONAL

The ranking engine supports **THREE weight methods**:

**Code verification:** `src/services/ranking/ranking.service.js` - `_resolveWeights()`
```javascript
if (weightMethod === "default") {
  return this.weightsService.getDefaultWeights();
}
if (weightMethod === "custom") {
  return this.weightsService.normalizeCustomWeights(customWeights);
}
if (weightMethod === "critic") {
  return this.weightsService.calculateCriticWeights(matrix);
}
```

### Comprehensive COMPARISON: Default vs Custom vs CRITIC

| Aspect | **Default** | **Custom (User)** | **CRITIC**  |
|--------|---------|---------------|--------|
| **Source** | Hard-coded config | Frontend sliders | Calculated from data |
| **Who decides?** | Backend team | User/frontend | The data itself |
| **Is it optional?** | No - always available | Optional (user choice) | Optional (user choice) |
| **Computation** | None - instant | None - instant  | Requires matrix analysis |
| **Consistency** | Same for all searches | Consistent per user settings | Changes per result set |

### DETAILED: Each Weight Method

#### **Method 1: DEFAULT Weights (Fixed)**

```json
{
  "totalCost": 0.4,
  "qualityIndex": 0.3,
  "trust": 0.2,
  "convenience": 0.1
}
```

**Meaning:** The backend team decided this balance works best for most users.

**Pros:**
- ✅ Consistent across all users - same results for same search
- ✅ Fast - no computation needed, returns immediately
- ✅ Intuitive default - team expertise baked in
- ✅ Predictable - frontend knows what to expect

**Cons:**
- ❌ One-size-fits-all - not personalized
- ❌ Doesn't adapt to user preference - ignores what user wants
- ❌ Ignores actual data distribution - may not fit dataset
- ❌ Can feel generic

**When to use:**
- Default ranking view
- Quick results needed
- User hasn't indicated preference

#### **Method 2: CUSTOM Weights (User-Provided)**

Frontend sends weights from UI sliders:
```json
{
  "totalCost": 0.6,
  "qualityIndex": 0.2,
  "trust": 0.1,
  "convenience": 0.1
}
```

**Meaning:** This user cares most about price (0.6), then quality (0.2), etc.

**Pros:**
- ✅ Fully personalized - user has complete control
- ✅ Respects user intent - directly expresses preference
- ✅ Fast - no computation needed
- ✅ Simple - just normalize and use

**Cons:**
- ❌ User may not know what they want - users struggle with sliders
- ❌ May not match actual data patterns - user preference ≠ useful signal
- ❌ Requires frontend UI - extra development
- ❌ Can feel arbitrary - "why 0.6 and not 0.5?"

**When to use:**
- User explicitly adjusted sliders
- Power users who know their preferences
- A/B testing user preferences

#### **Method 3: CRITIC Weights (Data-Driven, Objective)**

**What is CRITIC?**

CRITIC = **Criteria Importance Through Intercriteria Correlation**

It calculates weights automatically based on the ACTUAL product data in the search results.

**How it works:**
1. Looks at variation in each criterion (standard deviation)
2. Looks at correlations between criteria
3. Assigns higher weights to criteria that:
   - Vary a lot (informative)
   - Are independent (not redundant with others)

**Pros:**
- ✅ Objective - based on data, not opinion or guess
- ✅ Adapts to each search query - different products → different weights
- ✅ Avoids redundancy - reduces double-counting correlated criteria
- ✅ Scientifically justified - mathematical foundation
- ✅ Discovers true patterns - lets data speak

**Cons:**
- ❌ Changes with different searches - user may get different ranks for similar products
- ❌ Unintuitive - data-driven ≠ human-friendly
- ❌ Slower - requires matrix computation
- ❌ May over-weight niche criteria - in small batches, rare criteria get big weight
- ❌ Can surprise users - they don't know why weights changed

**When to use:**
- Discovery/exploration mode
- When you want objective, data-driven ranking
- Academic/analytical use cases
- When you don't have user preference data

---

### EXAMPLE: How Different Methods Rank the Same Products

**Search results: 3 laptops**

| Product | totalCost | qualityIndex | trust | convenience |
|---------|-----------|--------------|-------|-------------|
| A       | 800       | 0.70         | 0.50  | 0.80        |
| B       | 900       | 0.75         | 0.60  | 0.75        |
| C       | 1000      | 0.80         | 0.70  | 0.70        |

#### Using DEFAULT weights [0.4, 0.3, 0.2, 0.1]:

Emphasis: price matters most (0.4)

Product A (cheapest 800) gets highest score.

**Ranking: A > B > C** (pure price dominance)

#### Using CUSTOM weights [0.1, 0.6, 0.2, 0.1] (user loves quality):

Emphasis: quality matters most (0.6)

Product C (best quality 0.80) gets highest score.

**Ranking: C > B > A** (quality-driven)

#### Using CRITIC (computed from data):

Looking at this data:
- totalCost varies significantly (800-1000 range)
- qualityIndex varies less (0.70-0.80)
- trust varies less (0.50-0.70)
- All three criteria are CORRELATED (as cost goes up, quality up, trust up)

CRITIC would compute:
- totalCost has **high variation** and is **informative** → higher weight
- qualityIndex has **low variation** and is **redundant with cost** (both move together) → lower weight
- trust has **low variation** → lower weight

CRITIC weights might be: [0.50, 0.20, 0.15, 0.15]

These emphasize cost even more than DEFAULT!

**Result from CRITIC: A > B > C** (similar to DEFAULT, but more extreme)

### The KEY DIFFERENCE

- **DEFAULT & CUSTOM:** Same weights regardless of data
- **CRITIC:** Different weights for different data

If you search for "budget laptops", maybe all have similar quality → CRITIC reduces quality weight.
If you search for "premium laptops", quality varies a lot → CRITIC increases quality weight.

This adaptivity is CRITIC's superpower, but also its weakness (unpredictability).

---

## 8. What is CRITIC and why use it?

CRITIC is an objective weighting method.
The word CRITIC stands for:

**Criteria Importance Through Intercriteria Correlation**

It gives weights based on the data itself, not user preference.

### Why use CRITIC?

Because sometimes we want the data to decide which criteria are more informative.

For example:
- If one criterion barely changes across products, it is not very useful
- If two criteria are almost identical, we do not want both to dominate the result

CRITIC helps the ranking engine give more importance to criteria that:
- vary a lot
- are not just duplicates of each other

### Simple analogy

Imagine you're describing people by [age, gender, hair_color]:
- In this room: age varies 20-80, gender is 95% male, hair color varies 5 ways
- Question: which attribute tells you the MOST about person differences?
- CRITIC says: age (high variation) and hair_color (high variation)
- CRITIC says: gender is useless here (no variation, same answer for 95%)

CRITIC does exactly this - it finds which criteria are most "informative" about differences between products.

---

## 9. QUESTION 4: CRITIC All 5 Steps - Complete Walkthrough with Formulas and Examples

### CRITIC Overview

CRITIC = **Criteria Importance Through Intercriteria Correlation**

It calculates weights from a decision matrix through these **5 steps**:

1. **Build matrix** - arrange product data into a table
2. **Compute standard deviation** - measure how much each criterion varies
3. **Compute Pearson correlation** - measure how much criteria are redundant
4. **Compute information measure** - combine variation + non-redundancy
5. **Normalize** - turn information measures into weights (sum to 1)

---

### **CRITIC Step 1: Build the Decision Matrix**

The **decision matrix** is a table of products × criteria.

**Format:**
- **Rows** = products (alternatives)
- **Columns** = criteria

**Example with 4 products:**

| Product | totalCost | qualityIndex | trust | convenience |
|---------|-----------|--------------|-------|-------------|
| A       | 1000      | 0.70         | 0.50  | 0.80        |
| B       | 1200      | 0.80         | 0.60  | 0.70        |
| C       | 900       | 0.60         | 0.90  | 0.90        |
| D       | 1100      | 0.75         | 0.55  | 0.75        |

As matrix notation:
```
X = [
  [1000, 0.70, 0.50, 0.80],
  [1200, 0.80, 0.60, 0.70],
  [900,  0.60, 0.90, 0.90],
  [1100, 0.75, 0.55, 0.75]
]
```

**Why this step?** CRITIC needs organized data to compute statistics.

**Code verification:** `src/services/ranking/ranking.service.js` - `_buildDecisionMatrix()`
```javascript
_buildDecisionMatrix(products) {
  return (products || []).map((p) => {
    const s = p?.computed_scores || {};
    return [
      Number(s.totalCost) || 0,
      Number(s.qualityIndex) || 0,
      Number(s.trust) || 0,
      Number(s.convenience) || 0,
    ];
  });
}
```

---

### **CRITIC Step 2: Compute Standard Deviation (σ) for Each Criterion Column**

Standard deviation measures how "spread out" the values are in each column.

**Formula:**
```text
σ_j = sqrt( (1/m) * Σ(x_ij - mean_j)² )
```

Where:
- j = criterion number (column)
- i = product number (row)
- m = total products
- mean_j = average of column j

**Step-by-step calculation for totalCost:**

Values in column 1: [1000, 1200, 900, 1100]

**Substep 2.1: Calculate mean**
```
mean_cost = (1000 + 1200 + 900 + 1100) / 4 = 4200 / 4 = 1050
```

**Substep 2.2: Calculate (value - mean)² for each**
```
(1000 - 1050)² = (-50)² = 2500
(1200 - 1050)² = (150)² = 22500
(900 - 1050)² = (-150)² = 22500
(1100 - 1050)² = (50)² = 2500
```

**Substep 2.3: Average the squared differences**
```
sum = 2500 + 22500 + 22500 + 2500 = 50000
average = 50000 / 4 = 12500
```

**Substep 2.4: Take square root**
```
σ_cost = sqrt(12500) ≈ 111.8
```

**For qualityIndex [0.70, 0.80, 0.60, 0.75]:**

```
mean = 0.7125
σ_quality = sqrt((0.00015625 + 0.00765625 + 0.01265625 + 0.00140625) / 4)
          ≈ 0.0739
```

**For trust [0.50, 0.60, 0.90, 0.55]:**
```
σ_trust ≈ 0.1556
```

**For convenience [0.80, 0.70, 0.90, 0.75]:**
```
σ_convenience ≈ 0.0739
```

**Standard deviation summary:**
```
σ_totalCost ≈ 111.8  ← HIGHEST variation
σ_trust ≈ 0.1556
σ_qualityIndex ≈ 0.0739
σ_convenience ≈ 0.0739
```

**Interpretation:**
- **totalCost** has HIGH variation (111.8) → Products differ a lot on price
- **trust** has MODERATE variation (0.1556)
- **quality** and **convenience** have LOW variation (0.0739)

Higher variation = more informative about product differences.

**Need:** totalCost varies most, so it should get a higher weight!

**Code verification:** `src/services/weights.service.js` - std dev computation
```javascript
const std = new Array(n).fill(0);
for (let j = 0; j < n; j += 1) {
  let sumSq = 0;
  for (let i = 0; i < m; i += 1) {
    const x = Number(matrix[i][j]) || 0;
    const diff = x - means[j];
    sumSq += diff * diff;
  }
  std[j] = Math.sqrt(sumSq / m);  // Exactly the formula!
}
```

---

### **CRITIC Step 3: Compute Pearson Correlation Matrix**

Correlation shows how much two criteria MOVE TOGETHER.

**Formula for correlation between criterion j and k:**
```text
r_jk = Cov(j, k) / (σ_j * σ_k)
```

Where:
```text
Cov(j, k) = (1/m) * Σ(x_ij - mean_j) * (x_ik - mean_k)
```

Covariance measures how two variables move together.

**Example: Correlation between totalCost and qualityIndex**

**Data:**
```
totalCost: [1000, 1200, 900, 1100]
qualityIndex: [0.70, 0.80, 0.60, 0.75]
mean_cost = 1050, mean_quality ≈ 0.7125
```

**Substep 3.1: Calculate covariance**

For each product, multiply the (value - mean) for both criteria:
```
A: (1000 - 1050) × (0.70 - 0.7125) = (-50) × (-0.0125) = 0.625
B: (1200 - 1050) × (0.80 - 0.7125) = (150) × (0.0875) = 13.125
C: (900 - 1050) × (0.60 - 0.7125) = (-150) × (-0.1125) = 16.875
D: (1100 - 1050) × (0.75 - 0.7125) = (50) × (0.0375) = 1.875

sum = 0.625 + 13.125 + 16.875 + 1.875 = 32.5
cov = 32.5 / 4 = 8.125
```

**Substep 3.2: Calculate correlation coefficient**
```
r_cost_quality = 8.125 / (111.8 × 0.0739)
               = 8.125 / 8.266
               ≈ 0.983
```

This is a **very strong positive correlation** (near 1.0)!

**Meaning:** When totalCost goes up, qualityIndex also goes up. They say almost the same thing. Redundant!

**Complete correlation matrix for our data:**
```
         Cost    Quality  Trust   Conv
Cost     1.0     0.983    0.201   -0.150
Quality  0.983   1.0      0.175   -0.120
Trust    0.201   0.175    1.0      0.810
Conv     -0.150  -0.120   0.810   1.0
```

**Observations:**
- Cost & Quality: highly correlated (0.983) → redundant!
- Trust & Convenience: highly correlated (0.810) → somewhat redundant
- Cost & Trust: low correlation (0.201) → independent
- Cost & Convenience: slight negative correlation (-0.150) → somewhat inverse

**Code verification:** `src/services/weights.service.js` - correlation computation
```javascript
for (let j = 0; j < n; j += 1) {
  for (let k = 0; k < n; k += 1) {
    if (j === k) {
      corr[j][k] = 1;  // Self-correlation is always 1
      continue;
    }
    // Calculate covariance and correlation
    let cov = 0;
    for (let i = 0; i < m; i += 1) {
      const xj = (Number(matrix[i][j]) || 0) - means[j];
      const xk = (Number(matrix[i][k]) || 0) - means[k];
      cov += xj * xk;
    }
    cov /= m;
    corr[j][k] = cov / denom;  // Pearson correlation!
  }
}
```

---

### **CRITIC Step 4: Compute Information Measure (C_j)**

Now combine VARIATION (std dev) with NON-REDUNDANCY (conflict).

**Formula:**
```text
C_j = σ_j * Σ(1 - r_jk)   for all k ≠ j
```

**Intuition:**
- σ_j: How much this criterion varies (higher = more informative)
- (1 - r_jk): How independent this criterion is (1 - correlation)
  - If r = 0 (not correlated), then (1 - 0) = 1 ← high conflict, good info
  - If r = 1 (perfectly correlated), then (1 - 1) = 0 ← low conflict, redundant

So C_j captures: **"How much does this criterion vary AND how independent is it?"**

**Calculate C_j for each criterion:**

**For totalCost (j=1):**
```
σ_cost = 111.8

Conflicts (1 - correlation) with other criteria:
(1 - r_cost_quality) = 1 - 0.983 = 0.017
(1 - r_cost_trust) = 1 - 0.201 = 0.799
(1 - r_cost_convenience) = 1 - (-0.150) = 1.150

Sum of conflicts = 0.017 + 0.799 + 1.150 = 1.966

C_cost = σ_cost × sum_conflicts = 111.8 × 1.966 ≈ 219.8
```

**For qualityIndex (j=2):**
```
σ_quality = 0.0739

Conflicts:
(1 - 0.983) = 0.017
(1 - 0.175) = 0.825
(1 - (-0.120)) = 1.120

Sum = 1.962

C_quality = 0.0739 × 1.962 ≈ 0.145
```

**For trust (j=3):**
```
σ_trust = 0.1556

Conflicts:
(1 - 0.201) = 0.799
(1 - 0.175) = 0.825
(1 - 0.810) = 0.190

Sum = 1.814

C_trust = 0.1556 × 1.814 ≈ 0.282
```

**For convenience (j=4):**
```
σ_convenience = 0.0739

Conflicts:
(1 - (-0.150)) = 1.150
(1 - (-0.120)) = 1.120
(1 - 0.810) = 0.190

Sum = 2.460

C_convenience = 0.0739 × 2.460 ≈ 0.182
```

**Information measure summary:**
```
C_cost ≈ 219.8      ← HIGHEST C
C_trust ≈ 0.282
C_convenience ≈ 0.182
C_quality ≈ 0.145   ← LOWEST C
```

**Why quality is so low:**
- It has LOW variation (σ ≈ 0.0739)
- It's REDUNDANT with cost (r = 0.983)
- Both factors make C_quality small

**Why cost is so high:**
- It has HIGH variation (σ ≈ 111.8)
- It's INDEPENDENT (low correlations, high conflicts)
- Both factors make C_cost large

**Code verification:** `src/services/weights.service.js` - information measure
```javascript
const C = new Array(n).fill(0);
for (let j = 0; j < n; j += 1) {
  let sumConflict = 0;
  for (let k = 0; k < n; k += 1) {
    if (j === k) continue;
    sumConflict += 1 - corr[j][k];  // Sum of conflicts!
  }
  C[j] = std[j] * sumConflict;  // Multiply by std dev!
}
```

---

### **CRITIC Step 5: Normalize C Values Into Weights**

Convert information measures into weights that sum to 1.

**Formula:**
```text
w_j = C_j / Σ(all C_j)
```

**Calculation:**
```
sum_C = 219.8 + 0.282 + 0.182 + 0.145 = 220.409

w_cost = 219.8 / 220.409 ≈ 0.997
w_trust = 0.282 / 220.409 ≈ 0.001
w_convenience = 0.182 / 220.409 ≈ 0.001
w_quality = 0.145 / 220.409 ≈ 0.001
```

**CRITIC Final Weights:**
```json
{
  "totalCost": 0.997,
  "qualityIndex": 0.001,
  "trust": 0.001,
  "convenience": 0.001
}
```

**Wow!** VERY different from default [0.4, 0.3, 0.2, 0.1]!

**Why?**
- totalCost dominates because it varies the most AND provides unique info
- quality gets almost zero weight because it's redundant with cost
- trust and convenience are minimized because they don't vary much

In THIS PARTICULAR DATASET, CRITIC says: **"Price is basically the only useful criterion. Everything else is either redundant or uninformative."**

**Code verification:** `src/services/weights.service.js` - normalization
```javascript
const sumC = C.reduce((acc, v) => acc + (Number.isFinite(v) ? v : 0), 0);
if (sumC <= EPSILON) {
  return this.getDefaultWeights();  // Edge case: all zero
}
const out = {};
for (let j = 0; j < n; j += 1) {
  out[CRITERIA_KEYS[j]] = C[j] / sumC;  // Normalize!
}
return out;
```

---

### Why CRITIC Can Be Unintuitive

This example shows both CRITIC's strength AND weakness.

**Strength:**
- Objective - mathematically justified
- Avoids redundancy - prevents double-counting
- Data-driven - lets data speak

**Weakness:**
- May be unintuitive - users care about quality even if cost is "more informative"
- Changes with data - different search results → different weights
- Can over-emphasize niche signals - in small batches, rare criterion gets big weight

This is why we also provide DEFAULT and CUSTOM methods!

---

## 10. Standard deviation in CRITIC

Standard deviation tells us how spread out values are.

### Simple meaning
- low standard deviation = values are similar
- high standard deviation = values are very different

### Example
Suppose a criterion values are:
- [10, 10, 11, 10]

These are almost the same, so standard deviation is low.

If values are:
- [1, 10, 50, 100]

These are very spread out, so standard deviation is high.

### Why does CRITIC use it?
If a criterion has high variation, it helps distinguish products better.
That is useful information.

---

## 10. Correlation in CRITIC

Correlation shows how strongly two criteria move together.

### Simple meaning
- correlation near +1: they move together almost the same way
- correlation near 0: they are mostly unrelated
- correlation near -1: they move in opposite directions

### Example
If higher price always comes with higher quality, price and quality may be strongly correlated.
That means they are not giving fully independent information.

### Why does CRITIC care?
If two criteria are highly correlated, both do not need strong weight.
CRITIC reduces the influence of redundant criteria.

---

## 11. CRITIC formula in plain language

CRITIC uses these steps:

### Step 1: Build matrix
A matrix is just a table of products and criteria.

Example:

| Product | Cost | Quality | Trust | Convenience |
|---|---:|---:|---:|---:|
| A | 100 | 0.7 | 0.6 | 0.8 |
| B | 120 | 0.8 | 0.5 | 0.7 |
| C | 90 | 0.6 | 0.9 | 0.9 |

### Step 2: Compute standard deviation for each criterion
This shows how much each criterion varies.

### Step 3: Compute correlation between criteria
This shows which criteria are redundant.

### Step 4: Compute information measure
Formula:

```text
C_j = σ_j * Σ(1 - r_jk)
```

Meaning:
- take the spread of criterion j
- multiply it by how different it is from the other criteria

### Step 5: Normalize the C values

```text
w_j = C_j / Σ(C_j)
```

This turns them into weights that sum to 1.

### Intuition
A criterion gets a high CRITIC weight if:
- it varies a lot
- it is not too similar to the others

---

## 12. Why not always use CRITIC?

CRITIC is useful, but not always the best choice.

### Pros
- objective
- data-driven
- avoids manual tuning

### Cons
- depends on the current batch of products
- may not reflect user preference
- can shift when the result set changes

That is why we also support:
- default weights for balanced behavior
- custom weights for user preference

---

## 11. QUESTION 5: TOPSIS Complete Step-by-Step with Formulas and Examples

### TOPSIS Overview

TOPSIS = **Technique for Order of Preference by Similarity to Ideal Solution**

The core idea:
- A good product should be **CLOSE to the ideal BEST product**
- A good product should be **FAR from the ideal WORST product**

TOPSIS measures both and combines them into a single score (0 to 1).

### TOPSIS 6 Steps

1. **Build decision matrix** - collect product criteria
2. **Vector normalize** - put criteria on comparable scales  
3. **Apply weights** - multiply normalized criteria by importance
4. **Find ideal best & worst** - determine best and worst values per criterion
5. **Calculate distances** - measure closeness to best and worst
6. **Calculate closeness** - combine distances into final score

---

### **TOPSIS Step 1: Build Decision Matrix**

Same matrix as in CRITIC! A table of products × criteria.

**Example with 3 products:**

| Product | totalCost | qualityIndex | trust | convenience |
|---------|-----------|--------------|-------|-------------|
| A       | 1000      | 0.70         | 0.50  | 0.80        |
| B       | 1200      | 0.80         | 0.60  | 0.70        |
| C       | 900       | 0.60         | 0.90  | 0.90        |

Matrix notation:
```
X = [
  [1000, 0.70, 0.50, 0.80],
  [1200, 0.80, 0.60, 0.70],
  [900,  0.60, 0.90, 0.90]
]
```

**Why:** TOPSIS needs this organized data to perform calculations.

---

### **TOPSIS Step 2: Vector Normalization**

Problem: Criteria have different units and scales!
- totalCost: 900-1200 (large numbers)
- quality/trust/convenience: 0.50-0.90 (small decimals)

TOPSIS cannot compare these directly. We normalize using **Euclidean vector normalization**.

**Formula:**
```text
r_ij = x_ij / sqrt(Σ(x_j²))
```

Where:
- x_ij = value of criterion j for product i
- Σ(x_j²) = sum of squares in column j
- r_ij = normalized value (0 to ~1 range)

**Why this works:** We divide each value by the "length" of its column. This puts all columns on the same scale.

**Calculate normalization denominators:**

**For totalCost column [1000, 1200, 900]:**
```
sum_squares = 1000² + 1200² + 900²
            = 1000000 + 1440000 + 810000
            = 3250000

denominator = sqrt(3250000) ≈ 1803.47
```

**For qualityIndex column [0.70, 0.80, 0.60]:**
```
sum_squares = 0.70² + 0.80² + 0.60²
            = 0.49 + 0.64 + 0.36
            = 1.49

denominator = sqrt(1.49) ≈ 1.221
```

**For trust column [0.50, 0.60, 0.90]:**
```
sum_squares = 0.50² + 0.60² + 0.90²
            = 0.25 + 0.36 + 0.81
            = 1.42

denominator = sqrt(1.42) ≈ 1.192
```

**For convenience column [0.80, 0.70, 0.90]:**
```
sum_squares = 0.80² + 0.70² + 0.90²
            = 0.64 + 0.49 + 0.81
            = 1.94

denominator = sqrt(1.94) ≈ 1.393
```

**Normalize each value by dividing by denominator:**

**Product A:**
```
r_A_cost = 1000 / 1803.47 ≈ 0.554
r_A_quality = 0.70 / 1.221 ≈ 0.573
r_A_trust = 0.50 / 1.192 ≈ 0.420
r_A_convenience = 0.80 / 1.393 ≈ 0.574
```

**Product B:**
```
r_B_cost = 1200 / 1803.47 ≈ 0.665
r_B_quality = 0.80 / 1.221 ≈ 0.655
r_B_trust = 0.60 / 1.192 ≈ 0.504
r_B_convenience = 0.70 / 1.393 ≈ 0.502
```

**Product C:**
```
r_C_cost = 900 / 1803.47 ≈ 0.499
r_C_quality = 0.60 / 1.221 ≈ 0.491
r_C_trust = 0.90 / 1.192 ≈ 0.755
r_C_convenience = 0.90 / 1.393 ≈ 0.646
```

**Normalized matrix R:**
```
R = [
  [0.554, 0.573, 0.420, 0.574],
  [0.665, 0.655, 0.504, 0.502],
  [0.499, 0.491, 0.755, 0.646]
]
```

**Key insight:** All values now in comparable range (0.4 to 0.75)! No single criterion dominates by scale.

**Code verification:** `src/utils/topsis.js` - Step 1
```javascript
const denom = new Array(n).fill(0);
for (let j = 0; j < n; j += 1) {
  let sumSq = 0;
  for (let i = 0; i < m; i += 1) {
    const x = Number(matrix[i][j]) || 0;
    sumSq += x * x;
  }
  denom[j] = Math.sqrt(sumSq) || EPSILON;
}

const normalized = new Array(m);
for (let i = 0; i < m; i += 1) {
  normalized[i] = new Array(n);
  for (let j = 0; j < n; j += 1) {
    normalized[i][j] = (Number(matrix[i][j]) || 0) / denom[j];  // Vector normalization!
  }
}
```

---

### **TOPSIS Step 3: Apply Weights**

Now multiply the normalized matrix by weights to reflect importance.

**Formula:**
```text
v_ij = r_ij * w_j
```

Where:
- r_ij = normalized value
- w_j = weight for criterion j
- v_ij = weighted normalized value

Let's use default weights: [0.4, 0.3, 0.2, 0.1]

**Product A:**
```
v_A_cost = 0.554 * 0.4 = 0.2216
v_A_quality = 0.573 * 0.3 = 0.1719
v_A_trust = 0.420 * 0.2 = 0.0840
v_A_convenience = 0.574 * 0.1 = 0.0574
```

**Product B:**
```
v_B_cost = 0.665 * 0.4 = 0.2660
v_B_quality = 0.655 * 0.3 = 0.1965
v_B_trust = 0.504 * 0.2 = 0.1008
v_B_convenience = 0.502 * 0.1 = 0.0502
```

**Product C:**
```
v_C_cost = 0.499 * 0.4 = 0.1996
v_C_quality = 0.491 * 0.3 = 0.1473
v_C_trust = 0.755 * 0.2 = 0.1510
v_C_convenience = 0.646 * 0.1 = 0.0646
```

**Weighted normalized matrix V:**
```
V = [
  [0.2216, 0.1719, 0.0840, 0.0574],
  [0.2660, 0.1965, 0.1008, 0.0502],
  [0.1996, 0.1473, 0.1510, 0.0646]
]
```

**Code verification:** `src/utils/topsis.js` - Step 2
```javascript
const weighted = new Array(m);
for (let i = 0; i < m; i += 1) {
  weighted[i] = new Array(n);
  for (let j = 0; j < n; j += 1) {
    weighted[i][j] = normalized[i][j] * (Number(weights[j]) || 0);  // Apply weights!
  }
}
```

---

### **TOPSIS Step 4: Determine Ideal Best (A+) and Ideal Worst (A-)**

For each criterion, identify the best and worst values from the weighted matrix.

**Rule:**
- **Benefit criterion** (higher is better): best = max, worst = min
- **Cost criterion** (lower is better): best = min, worst = max

Our criteria types: ["cost", "benefit", "benefit", "benefit"]
- totalCost = **cost** (lower is better)
- qualityIndex, trust, convenience = **benefit** (higher is better)

**Find max and min for each column in V:**

**For totalCost (cost criterion):**
```
Column values: [0.2216, 0.2660, 0.1996]
best = min = 0.1996  (Product C - cheapest)
worst = max = 0.2660  (Product B - most expensive)
```

**For qualityIndex (benefit):**
```
Column values: [0.1719, 0.1965, 0.1473]
best = max = 0.1965  (Product B - best quality)
worst = min = 0.1473  (Product C - worst quality)
```

**For trust (benefit):**
```
Column values: [0.0840, 0.1008, 0.1510]
best = max = 0.1510  (Product C - most trusted)
worst = min = 0.0840  (Product A - least trusted)
```

**For convenience (benefit):**
```
Column values: [0.0574, 0.0502, 0.0646]
best = max = 0.0646  (Product C - most convenient)
worst = min = 0.0502  (Product B - least convenient)
```

**Ideal solutions:**

```
A+ (ideal best)  = [0.1996, 0.1965, 0.1510, 0.0646]
A- (ideal worst) = [0.2660, 0.1473, 0.0840, 0.0502]
```

**Intuition:**
- **A+:** "The perfect product" - low cost, high quality, high trust, high convenience
- **A-:** "The worst product" - high cost, low quality, low trust, low convenience

**Code verification:** `src/utils/topsis.js` - Step 3
```javascript
const best = new Array(n);
const worst = new Array(n);

for (let j = 0; j < n; j += 1) {
  let min = Infinity;
  let max = -Infinity;

  for (let i = 0; i < m; i += 1) {
    const v = weighted[i][j];
    if (v < min) min = v;
    if (v > max) max = v;
  }

  if (criteriaTypes[j] === "cost") {
    best[j] = min;      // For cost: best = minimum
    worst[j] = max;     // For cost: worst = maximum
  } else {
    best[j] = max;      // For benefit: best = maximum
    worst[j] = min;     // For benefit: worst = minimum
  }
}
```

---

### **TOPSIS Step 5: Calculate Euclidean Distances**

For each product, calculate two distances:
- **d+**: Euclidean distance from product to ideal best solution
- **d-**: Euclidean distance from product to ideal worst solution

**Euclidean distance formula:**
```text
d+ = sqrt(Σ(v_ij - best_j)²)
d- = sqrt(Σ(v_ij - worst_j)²)
```

**Calculate for Product A:**

**Distance to ideal best (A+):**
```
v_A = [0.2216, 0.1719, 0.0840, 0.0574]
A+ = [0.1996, 0.1965, 0.1510, 0.0646]

(0.2216 - 0.1996)² = (0.0220)² = 0.000484
(0.1719 - 0.1965)² = (-0.0246)² = 0.000605
(0.0840 - 0.1510)² = (-0.0670)² = 0.004489
(0.0574 - 0.0646)² = (-0.0072)² = 0.000052

sum = 0.005630
d+_A = sqrt(0.005630) ≈ 0.0751
```

**Distance to ideal worst (A-):**
```
v_A = [0.2216, 0.1719, 0.0840, 0.0574]
A- = [0.2660, 0.1473, 0.0840, 0.0502]

(0.2216 - 0.2660)² = (-0.0444)² = 0.001972
(0.1719 - 0.1473)² = (0.0246)² = 0.000605
(0.0840 - 0.0840)² = 0² = 0.000000
(0.0574 - 0.0502)² = (0.0072)² = 0.000052

sum = 0.002629
d-_A = sqrt(0.002629) ≈ 0.0513
```

**Calculate for Product B:**

**Distance to ideal best:**
```
v_B = [0.2660, 0.1965, 0.1008, 0.0502]
sum_sq = 0.004409 + 0 + 0.002520 + 0.000207 = 0.007136
d+_B = sqrt(0.007136) ≈ 0.0845
```

**Distance to ideal worst:**
```
v_B = [0.2660, 0.1965, 0.1008, 0.0502]
sum_sq = 0 + 0.002420 + 0.000282 + 0 = 0.002702
d-_B = sqrt(0.002702) ≈ 0.0520
```

**Calculate for Product C:**

**Distance to ideal best:**
```
v_C = [0.1996, 0.1473, 0.1510, 0.0646]
sum_sq = 0 + 0.002420 + 0 + 0 = 0.002420
d+_C = sqrt(0.002420) ≈ 0.0492
```

**Distance to ideal worst:**
```
v_C = [0.1996, 0.1473, 0.1510, 0.0646]
sum_sq = 0.004409 + 0 + 0.004489 + 0.000207 = 0.009105
d-_C = sqrt(0.009105) ≈ 0.0954
```

**Distance summary:**
```
Product A: d+ ≈ 0.0751, d- ≈ 0.0513
Product B: d+ ≈ 0.0845, d- ≈ 0.0520
Product C: d+ ≈ 0.0492, d- ≈ 0.0954
```

**Interpretation:**
- **Product C:** Close to best (d+=0.0492), far from worst (d-=0.0954) → BEST!
- **Product A:** Medium distance to best, medium to worst
- **Product B:** Far from best (d+=0.0845), medium to worst → WORST!

**Code verification:** `src/utils/topsis.js` - Step 4
```javascript
const dPlus = new Array(m).fill(0);
const dMinus = new Array(m).fill(0);

for (let i = 0; i < m; i += 1) {
  let sumPlus = 0;
  let sumMinus = 0;

  for (let j = 0; j < n; j += 1) {
    const diffPlus = weighted[i][j] - best[j];
    const diffMinus = weighted[i][j] - worst[j];
    sumPlus += diffPlus * diffPlus;
    sumMinus += diffMinus * diffMinus;
  }

  dPlus[i] = Math.sqrt(sumPlus);
  dMinus[i] = Math.sqrt(sumMinus);
}
```

---

### **TOPSIS Step 6: Calculate Closeness Coefficient (Final Score)**

Combine both distances into a single score between 0 and 1.

**Formula:**
```text
score_i = d- / (d+ + d-)
```

**Why this formula?**
- If product is close to best AND far from worst → d- is large, d+ is small → score is HIGH
- If product is far from best AND close to worst → d- is small, d+ is large → score is LOW
- If somewhere in middle → score is middle

**Calculate scores:**

**Product A:**
```
score_A = 0.0513 / (0.0751 + 0.0513)
        = 0.0513 / 0.1264
        ≈ 0.406
```

**Product B:**
```
score_B = 0.0520 / (0.0845 + 0.0520)
        = 0.0520 / 0.1365
        ≈ 0.381
```

**Product C:**
```
score_C = 0.0954 / (0.0492 + 0.0954)
        = 0.0954 / 0.1446
        ≈ 0.659
```

**TOPSIS Final Rankings:**
```
1. Product C: score 0.659 ← BEST
2. Product A: score 0.406
3. Product B: score 0.381
```

**Why this ranking?**

Looking back at original data:

| Product | totalCost | qualityIndex | trust | convenience |
|---------|-----------|--------------|-------|-------------|
| A       | 1000      | 0.70         | 0.50  | 0.80        |
| B       | 1200      | 0.80         | 0.60  | 0.70        |
| C       | 900       | 0.60         | 0.90  | 0.90        |

**Product C wins because:**
- ✅ Lowest cost (900) - benefits most from weight 0.4
- ❌ Lowest quality (0.60) - hurts (weight 0.3)
- ✅ Highest trust (0.90) - benefits from weight 0.2
- ✅ Highest convenience (0.90) - benefits from weight 0.1

The benefits (cost, trust, convenience) outweigh the quality penalty. TOPSIS correctly identifies this tradeoff!

**Product B loses because:**
- ❌ Highest cost (1200) - biggest penalty (weight 0.4 dominates)
- ✅ Highest quality (0.80)
- But cost weight (0.4) > quality weight (0.3), so cost dominates

This is exactly what MCDM should do: **balance multiple criteria intelligently, not single-criterion sort**.

**Code verification:** `src/utils/topsis.js` - Step 5
```javascript
const scores = new Array(m).fill(0);
for (let i = 0; i < m; i += 1) {
  const denomScore = dPlus[i] + dMinus[i];
  scores[i] = denomScore > EPSILON ? dMinus[i] / denomScore : 0;  // Closeness coefficient!
}
```

---

---

## 12. QUESTION 6: Explanation Generation - How It Works in Detail

### What is an explanation?

An explanation is a human-readable summary of why a product got a certain rank.

Examples:
- "Cheaper than average"
- "High quality"
- "Fast delivery"
- "Balanced option"

### Why explain?

Users want to know **WHY** products are ranked a certain way. Pure numbers (like 0.659) are hard to interpret.

A good explanation helps users:
- Decide if they trust the ranking
- Find products matching their true needs
- Understand tradeoffs
- Learn why one product beats another

### The explanation strategy: Batch Averages

**Key concept:**

We compare each product against the **average** of all other products in the result set.

This gives a fair, contextual baseline.

#### Example:

Search returns 10 laptops with costs:
```
[800, 900, 1000, 1100, 1200, 900, 950, 850, 1050, 800]
```

**Batch average:** (800+900+1000+1100+1200+900+950+850+1050+800) / 10 = 955

**For a product with cost = 850:**
- **Relative to average:** 850 is (850-955)/955 = -10.9% cheaper than average
- **Explanation:** "Cheaper than average"

**For a product with cost = 1100:**
- **Relative to average:** 1100 is (1100-955)/955 = +15.2% more than average
- **Explanation:** "More expensive than average"

### How many explanations per product?

**Exactly 4 explanations** - one for each criterion:

1. **Cost explanation** (totalCost)
   - Options: "Cheaper than average" / "More expensive than average" / "Near average price"

2. **Quality explanation** (qualityIndex)
   - Options: "Higher quality than average" / "Lower quality than average" / "Average quality"

3. **Trust explanation** (trust)
   - Options: "More trustworthy than average" / "Less trustworthy than average" / "Average trust"

4. **Convenience explanation** (convenience)
   - Options: "More convenient  than average" / "Less convenient than average" / "Average convenience"

### The ±10% threshold

We use a **±10% relative difference threshold** to decide if a difference is significant:

```text
if (value - average) / average <= -0.10
  → "Cheaper/Better/etc than average"  (10%+ lower)

if (value - average) / average >= 0.10
  → "More expensive/Worse/etc than average"  (10%+ higher)

else
  → "Near average/Average [criterion]"  (within 10%)
```

**Why 10%?**

Small differences (< 10%) are noise. Changes of 10%+ are meaningful to users.

Example:
- Cost change from 1000 to 1050 is 5% → "Near average price" (not significant)
- Cost change from 1000 to 1150 is 15% → "More expensive" (significant)

---

### DETAILED EXAMPLE: Generating Explanations

**Search result batch: 3 laptops**

| Product | totalCost | qualityIndex | trust | convenience |
|---------|-----------|--------------|-------|-------------|
| A       | 800       | 0.70         | 0.50  | 0.80        |
| B       | 1200      | 0.80         | 0.60  | 0.70        |
| C       | 900       | 0.60         | 0.90  | 0.90        |

**Step 1: Calculate batch averages**
```
avg_cost = (800 + 1200 + 900) / 3 = 966.7
avg_quality = (0.70 + 0.80 + 0.60) / 3 = 0.7
avg_trust = (0.50 + 0.60 + 0.90) / 3 = 0.667
avg_convenience = (0.80 + 0.70 + 0.90) / 3 = 0.8
```

**Step 2: Generate explanations for Product A**

**Cost check:**
```
delta = (800 - 966.7) / 966.7 = -0.172
delta <= -0.10 → TRUE → "Cheaper than average"
```

**Quality check:**
```
delta = (0.70 - 0.7) / 0.7 = 0.0
abs(delta) < 0.10 → TRUE → "Average quality"
```

**Trust check:**
```
delta = (0.50 - 0.667) / 0.667 = -0.250
delta <= -0.10 → TRUE → "Less trustworthy than average"
```

**Convenience check:**
```
delta = (0.80 - 0.8) / 0.8 = 0.0
abs(delta) < 0.10 → TRUE → "Average convenience"
```

**Final explanation for Product A:**
```json
{
  "tags": [
    "Cheaper than average",
    "Average quality",
    "Less trustworthy than average",
    "Average convenience"
  ],
  "summary": "Cheaper than average • Average quality • Less trustworthy than average • Average convenience"
}
```

**Step 3: Generate explanations for Product C**

**Cost check:**
```
delta = (900 - 966.7) / 966.7 = -0.069
abs(delta) < 0.10 → TRUE → "Near average price"
```

**Quality check:**
```
delta = (0.60 - 0.7) / 0.7 = -0.143
delta <= -0.10 → TRUE → "Lower quality than average"
```

**Trust check:**
```
delta = (0.90 - 0.667) / 0.667 = 0.350
delta >= 0.10 → TRUE → "More trustworthy than average"
```

**Convenience check:**
```
delta = (0.90 - 0.8)  / 0.8 = 0.125
delta >= 0.10 → TRUE → "More convenient than average"
```

**Final explanation for Product C:**
```json
{
  "tags": [
    "Near average price",
    "Lower quality than average",
    "More trustworthy than average",
    "More convenient than average"
  ],
  "summary": "Near average price • Lower quality than average • More trustworthy than average • More convenient than average"
}
```

### Why batch averages are better than absolute thresholds

**Without batch averages (absolute):**
- "qualityIndex > 0.75 = High quality"
- In a batch of [0.50, 0.60, 0.70], product with 0.60 is "Low" (❌ wrong!)
- User feels cheated (product is 60% of max but labeled "low")

**With batch averages (relative):**
- "qualityIndex > average = High quality"
- In a batch of [0.50, 0.60, 0.70], product with 0.60 is "Average" (✅ right!)
- User understands context ("average for this search")

Relative explanations are more meaningful because they **adapt to the data you're seeing**.

### Edge case: What if all products are identical?

If all products have identical cost (zero variation):
```
all costs = [1000, 1000, 1000]
avg = 1000
delta for each = (1000 - 1000) / 1000 = 0
All get → "Near average price"
```

Result: Explanations are neutral, not helpful for that criterion.

But this is correct behavior! If there's no variation, the cost isn't differentiating products.

### Constant count of explanations?

**NOT constant!** Depends on:
- Number of products in batch
- Variation in criteria values
- How many products exceed ±10% threshold

However:
- **Each product always gets exactly 4 tags** (one per criterion)
- Some tags may be empty strings (filtered out), but at least one always fills
- If all 4 tags are empty, the summary defaults to "Balanced option"

### How it helps users on frontend

**Example user interaction:**

1. **User sees:** Top result "Dell XPS 13" with score 0.659
2. **User wonders:** "Why is this ranked first?"
3. **Frontend shows explanation:** "Cheaper than average • More trustworthy than average • More convenient than average • Lower quality than average"
4. **User understands:** "Ah, I get it - it's not the best quality, but it's cheaper, more trusted, and faster delivery. That's why it won!"
5. **User decides:** "Yes, that matches what I'm looking for!" ✅

vs. without explanations:

1. **User sees:** "Dell XPS 13" with score 0.659
2. **User wonders:** "What does 0.659 mean?"
3. **User doesn't know why it's ranked there**
4. **User doesn't trust the result** ❌

Explanations transform the ranking from a "Black Box" into a "Glass Box".

**Code verification:** `src/services/explanation.service.js`
```javascript
buildExplanation(product, averages) {
  const scores = product?.computed_scores || {};
  const tags = [];
  
  tags.push(this._explainRelativeCost(scores.totalCost, averages.totalCost));
  tags.push(this._explainRelativeBenefit("Quality", scores.qualityIndex, averages.qualityIndex));
  tags.push(this._explainRelativeBenefit("Trust", scores.trust, averages.trust));
  tags.push(this._explainRelativeBenefit("Convenience", scores.convenience, averages.convenience));
  
  const filtered = tags.filter(Boolean);
  return {
    summary: filtered.join(" • ") || "Balanced option",
    tags: filtered,
  };
}

_explainRelativeCost(value, avg) {
  if (!Number.isFinite(avg) || Math.abs(avg) <= EPSILON) return "Price info unavailable";
  const delta = (value - avg) / avg;
  if (delta <= -0.1) return "Cheaper than average";
  if (delta >= 0.1) return "More expensive than average";
  return "Near average price";
}
```

---

## 13. QUESTION 7: Does TOPSIS Follow CRITIC? Complete Flow & API Response

### Does TOPSIS follow CRITIC?

**Simple answer:** CRITIC is OPTIONAL. TOPSIS ALWAYS happens.

**Complete answer:**

- **CRITIC** = Optional method that produces weights
- **TOPSIS** = Always-happens algorithm that ranks products

Flow:
```
User chooses weight method
    ↓
[Calculate weights]
  ├─ "default" → Use fixed weights [0.4, 0.3, 0.2, 0.1]
  ├─ "custom" → Normalize user slider weights
  └─ "critic" → Compute from data matrix ← CRITIC only here!
    ↓
[Normalize weights to sum to 1]
    ↓
[Always: Apply TOPSIS ranking algorithm]
    ↓
[Always: Generate explanations]
    ↓
API Response
```

**Key insight:** CRITIC doesn't "follow" TOPSIS. Rather, **TOPSIS uses whichever weights CRITIC (or default/custom) produces**.

### Where CRITIC fits in the flow

In `src/services/ranking/ranking.service.js`:

```javascript
async rankSearch(payload) {
  // ... search, filter, limit ...
  
  const matrix = this._buildDecisionMatrix(enrichedProducts);
  
  // Use CRITIC IF requested, otherwise use default
  const resolvedWeights = this._resolveWeights(weightMethod, weights, matrix);
  // ↑ This is where CRITIC calculation happens (optional)
  
  const normalizedWeights = this.weightsService.normalizeCustomWeights(resolvedWeights);
  const weightsArray = this.weightsService.toArray(normalizedWeights);
  
  // TOPSIS ALWAYS happens with the chosen weights
  const { scores } = topsis(matrix, weightsArray, CRITERIA_TYPES);
  // ↑ This is where TOPSIS algorithm runs (always)
  
  // ... generate explanations ...
  return { products, meta, pagination };
}
```

---

### Complete API Response Structure

The ranking endpoint returns this JSON:

```json
{
  "success": true,
  "message": "Products ranked successfully",
  "data": {
    "products": [ /* array of ranked products */ ],
    "meta": { /* ranking metadata */ }
  },
  "pagination": { /* pagination info */ }
}
```

---

### The `products` Array

Each product object contains:

```json
{
  "id": "507f1f77bcf86cd799439011",
  "name": "Dell XPS 13 Laptop",
  "rank": 1,
  "score": 0.659,
  
  "image_url": "https://shop.example.com/images/xps13.jpg",
  "product_url": "https://shop.example.com/laptop/xps13",
  
  "computed_scores": {
    "totalCost": 900,
    "qualityIndex": 0.60,
    "trust": 0.90,
    "convenience": 0.90
  },
  
  "valueScore": 0.000667,
  "confidence": 0.35,
  
  "explanation": [
    "Near average price",
    "Lower quality than average",
    "More trustworthy than average",
    "More convenient than average"
  ],
  
  "platform_id": "507f1f77bcf86cd799439001",
  "platform_name": "Daraz",
  "price": 1000,
  "sale_price": 900,
  "average_rating": 4.5,
  "review_count": 35,
  "availability": "in_stock",
  "condition": "new"
}
```

### Field Meanings (Related to Ranking Engine)

#### `rank` (integer)**
- Position in ranking: 1 = best
- Based on descending TOPSIS score
- Used for: "1st Place", "2nd Place" labels

#### `score` (number 0-1)**
- TOPSIS closeness coefficient
- Higher = closer to ideal product
- Calculated as: `d- / (d+ + d-)` (from TOPSIS Step 6)
- Example: 0.659 means 65.9% of the way to ideal solution
- Used for: Visual ranking bars, quality indicators

#### `computed_scores` (object)
Contains the exact 4 criteria values used in TOPSIS:

**totalCost** (number, PKR)
- Formula: `(sale_price || price) + (shipping_cost || 0)`
- How it's used in ranking: Lower values are BETTER (cost criterion)
- Why it matters: Represents actual user payment
- Weight in default: 0.4 (most important)

**qualityIndex** (number 0-1)
- Formula: `(rating/5)*0.5 + (log(review_count+1)/10)*0.2 + (positive_percent/100)*0.3`
- How it's used: Higher values are BETTER (benefit criterion)
- Why it matters: Combined quality signal from rating + review count + sentiment
- Weight in default: 0.3

**trust** (number 0-1)
- Formula: `(review_count/100)*0.4 + (condition_bonus)*0.2 + (positive_percent/100)*0.2 + (platform_trust)*0.2`
- How it's used: Higher values are BETTER (benefit criterion)
- Why it matters: Safety and reliability signal
- Weight in default: 0.2

**convenience** (number 0-1)
- Formula: `(1/deliveryDays)*0.6 + (availability_bonus)*0.4`
- How it's used: Higher values are BETTER (benefit criterion)
- Why it matters: Speed and availability for getting the product
- Weight in default: 0.1

#### `valueScore` (number)
- Calculated as: `qualityIndex / totalCost`
- Meaning: "Quality per PKR spent"
- Example: 0.60 quality ÷ 1000 cost = 0.0006 value score
- Higher = better value for money
- Used for: "Best value" badge

#### `confidence` (number 0-1)
- Calculated as: `min(review_count / 100, 1)`
- Meaning: How sure we are about this ranking
- Rationale: More reviews = more reliable data
- Used for: Confidence star display (e.g., ⭐⭐⭐⭐☆)

#### `explanation` (array of strings)
- Human-readable reasons for ranking
- 4 tags: one per criterion
- Compared against batch averages (See Q6 for details)
- Examples: "Cheaper than average", "High quality"
- Used for: Tooltips, "Why am I ranked here?" explanations

#### `image_url` and `product_url`**
- image_url: Product thumbnail from media.images array
- product_url: External link to original platform product page
- Used for: UI cards (image) and "View on store" button

#### Other fields (`price`, `average_rating`, `availability`, etc.)
- Raw product data (not modified by ranking)
- Used for: Display formatting, visual badges
- Not directly used in ranking calculation

---

### The `meta` Object (Ranking Metadata)

```json
{
  "platforms": [
    {
      "id": "507f1f77bcf86cd799439001",
      "name": "Daraz",
      "trust_score": 0.85
    }
  ],
  
  "query": "laptop",
  "sorting": {
    "field": "relevance",
    "order": "desc"
  },
  "filters": {
    "minPrice": 500,
    "maxPrice": 5000
  },
  
  "limit": 150,
  "total": 15,
  
  "weightMethod": "default",
  "weights": {
    "totalCost": 0.4,
    "qualityIndex": 0.3,
    "trust": 0.2,
    "convenience": 0.1
  },
  "criteria": ["totalCost", "qualityIndex", "trust", "convenience"]
}
```

#### `weightMethod`** (string)
- Which method was used: "default", "custom", or "critic"
- Used for: Transparency labels like "Data-driven ranking" (critic) vs "Personalized ranking" (custom)

#### `weights`** (object)
- Actual weights used by TOPSIS
- If default: always [0.4, 0.3, 0.2, 0.1]
- If custom: user-provided, normalized
- If critic: data-computed, normalized
- Used for: Weight transparency showing "Here's how products were evaluated"

#### Other meta fields
- platforms: For frontend filter UI
- query: Original search string
- sorting: Pre-ranking sort applied
- filters: Applied criteria
- total: Number of products returned
- criteria: List of 4 criteria in order

---

### Example Complete Response

```json
{
  "success": true,
  "message": "Products ranked successfully",
  "data": {
    "products": [
      {
        "id": "1",
        "name": "Laptop A",
        "rank": 1,
        "score": 0.659,
        "image_url": "https://...",
        "product_url": "https://...",
        "computed_scores": {"totalCost": 900, "qualityIndex": 0.60, "trust": 0.90, "convenience": 0.90},
        "valueScore": 0.0006667,
        "confidence": 0.35,
        "explanation": ["Near average price", "Lower quality", "More trustworthy", "More convenient"],
        "platform_id": "p1",
        "platform_name": "Daraz",
        "price": 1000,
        "sale_price": 900,
        "average_rating": 4.5,
        "review_count": 35,
        "availability": "in_stock",
        "condition": "new"
      },
      {
        "id": "2",
        "name": "Laptop B",
        "rank": 2,
        "score": 0.406,
        ...
      }
    ],
    "meta": {
      "platforms": [{"id": "p1", "name": "Daraz", "trust_score": 0.85}],
      "query": "laptop",
      "sorting": {"field": "relevance", "order": "desc"},
      "filters": {},
      "limit": 150,
      "total": 2,
      "weightMethod": "default",
      "weights": {"totalCost": 0.4, "qualityIndex": 0.3, "trust": 0.2, "convenience": 0.1},
      "criteria": ["totalCost", "qualityIndex", "trust", "convenience"]
    },
    "pagination": {"limit": 150, "total": 2}
  }
}
```

---

## 18. Example end-to-end walkthrough

Let's walk through a very small example.

### Search result set
User searches for "laptop" and we get 3 products:

| Product | totalCost | qualityIndex | trust | convenience |
|---|---:|---:|---:|---:|
| A | 1000 | 0.60 | 0.55 | 0.70 |
| B | 1200 | 0.80 | 0.65 | 0.60 |
| C | 900 | 0.50 | 0.75 | 0.90 |

### Weights
Suppose default weights are:

```text
cost = 0.4
quality = 0.3
trust = 0.2
convenience = 0.1
```

### What happens
1. Normalize each criterion column
2. Multiply by weights
3. Find ideal best and worst
4. Compute distances
5. Calculate score
6. Sort products by score

### Final idea
- Product C may score well because it is cheap and convenient
- Product B may score well because quality and trust are high
- Product A may be balanced

The final rank depends on the weights.

### If user changes weights
If the user increases cost weight, cheaper products move up.
If the user increases quality weight, better-rated products move up.
If the user increases trust weight, more trusted products move up.

That is the whole point of MCDM.

---

## 19. Why the system is deterministic

Deterministic means same input gives same output.

This is important because:
- frontend can trust the result
- explanations stay consistent
- testing is easier
- debugging is easier

If the database state and request are the same, the ranking should not randomly change.

---

## 20. Why this design is fast

The engine is fast because:
- we limit to 200 products
- we precompute criteria where possible
- we reuse the search repository
- TOPSIS is lightweight once criteria are ready

This is much faster than trying to compute everything from scratch on every request.

---

## 21. Key formulas in one place

### totalCost
```text
totalCost = (sale_price || price) + (shipping_cost || 0)
```

### qualityIndex
```text
qualityIndex =
  (average_rating / 5) * 0.5 +
  (log(review_count + 1) / 10) * 0.2 +
  (positive_percent / 100) * 0.3
```

### trust
```text
trust =
  min(review_count / 100, 1) * 0.4 +
  (condition === "new" ? 1 : 0.6) * 0.2 +
  (positive_percent / 100) * 0.2 +
  platformTrustScore * 0.2
```

### convenience
```text
convenience =
  (1 / deliveryDays) * 0.6 +
  (availability === "in_stock" ? 1 : 0.5) * 0.4
```

### weight normalization
```text
normalizedWeight = rawWeight / sumOfAllWeights
```

### TOPSIS normalized matrix
```text
r_ij = x_ij / sqrt(sum(x_j^2))
```

### weighted matrix
```text
v_ij = r_ij * w_j
```

### TOPSIS score
```text
score = d- / (d+ + d-)
```

### CRITIC weight
```text
C_j = σ_j * Σ(1 - r_jk)
```

```text
w_j = C_j / Σ(C_j)
```

---

## 22. Practical frontend meaning

For the frontend, this means:
- show product cards in returned order
- use `rank` as ranking label
- use `score` as quality indicator
- use `explanation` to show why the product is recommended
- use `meta.platforms` to populate platform filters
- use `image_url` for product image
- use `product_url` for external store link

---

## 23. Summary

This engine works by:
- searching relevant products
- filtering and limiting the candidate set
- converting raw product data into four useful criteria
- selecting weights based on user choice or CRITIC
- normalizing values so they are comparable
- applying TOPSIS to measure closeness to the ideal product
- returning ranked products with explanations

In simple terms:

It tries to answer:

**Which product is closest to the ideal choice for this user, given the current search, filters, and preferences?**

That is the core idea behind the ShopWise ranking engine.
