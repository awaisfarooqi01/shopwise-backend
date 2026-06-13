# ShopWise MCDM Ranking Engine - Full Human Explanation

This document explains the ranking engine in plain language and technical detail.

It focuses on how the engine works step by step:
Search -> Limit -> Criteria -> Weights -> Normalize -> CRITIC (optional) -> TOPSIS -> Score -> Explain -> Respond

The goal is to rank products in a way that is:

- Fast
- Deterministic
- Explainable
- Good for frontend use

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

## 6. What does normalization mean?

Normalization means putting values onto a common scale so they can be compared fairly.

Different criteria have different units:

- price is in PKR
- rating is from 0 to 5
- reviews may be 0 to thousands
- delivery days may be 1 to 30

Without normalization, price would dominate everything because it has large raw numbers.

### Weight normalization

Before applying TOPSIS, weights must sum to 1.

Example:

```text
raw weights = [0.6, 0.2, 0.1, 0.1]
sum = 1.0
normalized weights = same values
```

If user sends:

```text
[5, 3, 2, 0]
```

Then we normalize:

```text
sum = 10
normalized = [0.5, 0.3, 0.2, 0]
```

### Why normalization is needed

It prevents one criterion from overpowering the others only because of number scale.

---

## 7. What is CRITIC and why use it?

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

---

## 8. CRITIC explained in simple language

CRITIC looks at two ideas:

1. **Variation**

   - If a criterion changes a lot between products, it can help separate products better.
2. **Conflict / correlation**

   - If two criteria move together almost the same way, they are redundant.

CRITIC gives more weight to criteria that are both:

- informative
- not redundant

---

## 9. Standard deviation in CRITIC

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
| ------- | ---: | ------: | ----: | ----------: |
| A       |  100 |     0.7 |   0.6 |         0.8 |
| B       |  120 |     0.8 |   0.5 |         0.7 |
| C       |   90 |     0.6 |   0.9 |         0.9 |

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

## 13. Why TOPSIS?

TOPSIS stands for:

**Technique for Order of Preference by Similarity to Ideal Solution**

That sounds complex, but the idea is simple:

A good product should be:

- close to the best possible product
- far from the worst possible product

TOPSIS measures both.

### Why is this useful?

Because it does not just ask:

- is this product good?

It asks:

- how close is this product to being the best overall?
- how far is it from being the worst?

That is a very natural way to rank choices.

---

## 14. TOPSIS explained step by step

Suppose we have 3 products and 4 criteria.

### Step 1: Start with the decision matrix

Each row = one product.
Each column = one criterion.

Example:

| Product | totalCost | qualityIndex | trust | convenience |
| ------- | --------: | -----------: | ----: | ----------: |
| A       |       100 |         0.70 |  0.50 |        0.80 |
| B       |       120 |         0.80 |  0.60 |        0.70 |
| C       |        90 |         0.60 |  0.90 |        0.90 |

### Step 2: Normalize matrix

TOPSIS first scales each column using vector normalization:

```text
r_ij = x_ij / sqrt(sum(x_j^2))
```

Meaning:

- divide each value by the square root of the sum of squares in that column
- this puts all criteria on a comparable scale

### Step 3: Apply weights

```text
v_ij = r_ij * w_j
```

This makes important criteria count more.

### Step 4: Find ideal best and ideal worst

For each criterion:

- if it is a benefit criterion, best = maximum, worst = minimum
- if it is a cost criterion, best = minimum, worst = maximum

For our engine:

- totalCost is cost
- qualityIndex, trust, convenience are benefit

### Step 5: Measure distance to best and worst

For each product:

```text
d+ = distance to ideal best
d- = distance to ideal worst
```

This uses Euclidean distance.

### Step 6: Compute final score

```text
score = d- / (d+ + d-)
```

### What does this mean?

- If a product is close to the best and far from the worst, score becomes high
- If a product is close to the worst, score becomes low

### Why scores are between 0 and 1

Because the formula is a ratio.
That makes the score easy to interpret.

---

## 15. A simple TOPSIS example

Imagine two products:

### Product A

- cheap
- good rating
- moderate trust
- fast delivery

### Product B

- more expensive
- slightly better trust
- slower delivery

If the user cares most about price and quality, Product A may rank higher.
If the user cares most about trust, Product B may rise.

TOPSIS finds the best compromise based on the selected weights.

---

## 16. Why sort by score at the end?

After TOPSIS, each product has a score.
The final rank is just the score order.

Higher score = better product according to current weights and criteria.

So we sort descending:

```text
products.sort((a, b) => b.score - a.score)
```

We do this after scoring because sorting before ranking would not reflect the multi-criteria result.

---

## 17. Why do we generate explanations?

A ranking engine is more useful when it can answer:

- Why did this product rank high?
- Why is this product below another one?

So we generate explanations relative to the batch average.

### Example explanation ideas

- Cheaper than average
- High quality
- High trust
- High convenience

### Why compare against averages?

Averages give a fair baseline.

If a product is cheaper than the average product in the result set, that is meaningful.
If its quality is above average, that is also meaningful.

### Why not use raw criteria only?

Raw numbers are hard for humans to interpret.
Relative statements are easier:

- cheaper than average
- more expensive than average
- high quality
- low trust

---

## 18. Example end-to-end walkthrough

Let's walk through a very small example.

### Search result set

User searches for "laptop" and we get 3 products:

| Product | totalCost | qualityIndex | trust | convenience |
| ------- | --------: | -----------: | ----: | ----------: |
| A       |      1000 |         0.60 |  0.55 |        0.70 |
| B       |      1200 |         0.80 |  0.65 |        0.60 |
| C       |       900 |         0.50 |  0.75 |        0.90 |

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
