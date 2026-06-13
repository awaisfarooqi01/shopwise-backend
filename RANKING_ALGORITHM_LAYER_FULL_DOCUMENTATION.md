# RANKING_ALGORITHM_LAYER_FULL_DOCUMENTATION

## Table of Contents

1. System Purpose and Context
2. Why Multi-Criteria Ranking Is Needed
3. Algorithm Layer Design (Code-Independent)
4. Criteria Modeling and Decision Types
5. User Preference Modeling in Detail
6. Weight Generation Methods
7. Ranking Algorithms in the Layer
8. Why TOPSIS Is a Strong Baseline
9. End-to-End Ranking Workflow
10. Full Worked Example with User Preference Impact
11. Additional Example: Objective Weights with CRITIC
12. Explanation Layer: Making Results Defensible
13. Edge Cases and Robustness Rules
14. Performance and Scalability of the Algorithm Layer
15. Limitations and Academic Discussion
16. Recommended Extensions
17. Viva Questions and High-Quality Answers

---

## 1. System Purpose and Context

This document defines a complete, defense-ready ranking algorithm layer for product search and recommendation. It is intentionally independent from implementation files and focuses only on method, logic, mathematics, and design rationale.

Goal:

- Rank alternatives when multiple criteria conflict.
- Adapt ranking to user preferences.
- Remain mathematically explainable in academic defense.

Typical alternatives:

- Products
- Sellers
- Plans
- Services

Typical criteria:

- Cost-like criteria (lower is better)
- Benefit-like criteria (higher is better)

---

## 2. Why Multi-Criteria Ranking Is Needed

Single-field sorting fails in real decision systems:

- Lowest price can have low trust.
- Highest rating can be expensive.
- Fast delivery can come with poor quality.

This is a classic multi-criteria decision-making problem (MCDM):

- You need to optimize multiple objectives simultaneously.
- Objectives can conflict.
- Users have different preference profiles.

Real-world analogy:

Choosing a university is not just about tuition fee. It also includes reputation, distance, employability, and scholarship support. A robust ranking model combines all factors instead of optimizing only one.

---

## 3. Algorithm Layer Design (Code-Independent)

A practical algorithm layer should be modular and method-agnostic.

### 3.1 Logical Components

1. Candidate Set Builder

- Produces alternatives after search/filter.

2. Feature and Criteria Extractor

- Converts raw attributes into decision criteria.

3. Preference Engine

- Converts user intent or slider input into weights.

4. Weight Engine

- Supports manual, default, and objective weight strategies.

5. Scoring Engine

- Executes selected ranking algorithm (TOPSIS, WSM, VIKOR, etc.).

6. Explanation Engine

- Generates human-readable reasons for rank.

7. Policy and Guardrail Layer

- Handles constraints, missing data, tie-breaking, and fairness rules.

### 3.2 Why This Layering Is Important

- Method interchangeability: algorithm can be switched without redesigning all stages.
- Better experimentation: compare methods under same input pipeline.
- Explainability: each stage has clear responsibility.

---

## 4. Criteria Modeling and Decision Types

Let there be:

- m alternatives
- n criteria
- decision matrix X of size m x n

$$
X = [x_{ij}], \quad i=1,...,m, \quad j=1,...,n
$$

Each criterion must be labeled as either:

- Cost criterion: lower is better
- Benefit criterion: higher is better

Example set:

- Total Cost: cost
- Quality Score: benefit
- Trust Score: benefit
- Convenience Score: benefit

Design principle:

A criterion must be semantically stable. If a criterion definition changes over time, ranking consistency breaks.

---

## 5. User Preference Modeling in Detail

This is the most important part for personalized ranking.

### 5.1 Preference Input Types

1. Direct Sliders

- User sets relative importance values (for example 0 to 100).

2. Preference Presets

- Budget First
- Quality First
- Trusted Sellers
- Fast Delivery

3. Pairwise Preference Questions

- User compares criterion A vs B (AHP-like elicitation).

4. Behavioral Preferences

- Inferred from clicks, conversions, and dwell time.

### 5.2 Hard Constraints vs Soft Preferences

Hard constraints:

- Mandatory conditions
- Example: budget <= 100000

Soft preferences:

- Influence ordering but do not hard reject alternatives
- Example: prefer lower cost and higher trust

Best practice:

- Apply hard constraints before ranking.
- Apply soft preferences during scoring.

### 5.3 Converting Preferences to Weights

Raw user weights often do not sum to 1.

Normalize:

$$
w_j = \frac{p_j}{\sum_{k=1}^{n} p_k}
$$

where:

- p_j is raw preference value for criterion j
- w_j is normalized weight
- sum of all w_j equals 1

### 5.4 Why User Preference Is Powerful

Same dataset can produce different rankings for different users, which is expected and desirable.

- Budget-sensitive user should see cheaper options higher.
- Quality-sensitive user should see higher quality options higher.

This is not inconsistency. This is controlled personalization.

### 5.5 Preference Guardrails

To prevent unstable behavior:

- enforce non-negative weights
- normalize every request
- define max dominance rule (for example no single criterion > 0.8 unless user confirms)
- provide fallback to default weights if input is invalid

---

## 6. Weight Generation Methods

A strong ranking layer supports more than one weight strategy.

### 6.1 Default Weights (Policy-Driven)

- Fixed weights defined by domain policy.
- Best for stable, predictable ranking.

Use case:

- public ranking where business policy must remain consistent.

### 6.2 Custom Weights (User-Driven)

- Weights derived from user sliders or profile.
- Best for personalization.

Use case:

- interactive search and recommendation interfaces.

### 6.3 Objective Weights (Data-Driven, CRITIC)

CRITIC assigns higher weight to criteria with:

- high discrimination power (high standard deviation)
- low redundancy with other criteria (low correlation)

Core equations:

$$
C_j = \sigma_j \sum_{k \ne j} (1 - r_{jk})
$$

$$
w_j = \frac{C_j}{\sum_j C_j}
$$

where:

- sigma_j is standard deviation of criterion j
- r_jk is correlation between criteria j and k

Use case:

- objective baseline when user preferences are unknown.

### 6.4 Hybrid Weighting

Combine user intent and objective structure:

$$
w_j^{final} = \alpha w_j^{user} + (1-\alpha) w_j^{objective}
$$

with alpha in [0,1].

Use case:

- balance personalization and statistical robustness.

---

## 7. Ranking Algorithms in the Layer

A mature algorithm layer can expose multiple ranking methods.

### 7.1 Weighted Sum Model (WSM)

Formula:

$$
Score_i = \sum_{j=1}^{n} w_j z_{ij}
$$

where z_ij is normalized criterion value.

Pros:

- simple
- fast
- easy to explain

Cons:

- weak handling of geometric distance to ideal
- sensitive to normalization quality

Best when:

- speed is top priority and criteria are well-behaved.

### 7.2 Weighted Product Model (WPM)

Formula:

$$
Score_i = \prod_{j=1}^{n} z_{ij}^{w_j}
$$

Pros:

- multiplicative sensitivity
- penalizes very low criterion values strongly

Cons:

- less intuitive for non-technical audiences
- undefined behavior if values hit zero without smoothing

### 7.3 TOPSIS

Principle:

- best alternative is closest to ideal best and farthest from ideal worst.

Main steps:

1. Normalize matrix
2. Apply weights
3. Build ideal best and ideal worst
4. Compute distances
5. Compute closeness score

Final score:

$$
S_i = \frac{d_i^-}{d_i^+ + d_i^-}
$$

Pros:

- handles cost and benefit criteria naturally
- interpretable geometric meaning
- strong for conflicting criteria

Cons:

- sensitive to weight setting
- depends on chosen normalization

### 7.4 VIKOR

Principle:

- compromise ranking between group utility and individual regret.

Key concept:

- balances overall satisfaction and worst-criterion dissatisfaction.

Pros:

- strong compromise-focused ranking

Cons:

- additional parameters and interpretation complexity

### 7.5 PROMETHEE and ELECTRE (Outranking Family)

Principle:

- pairwise dominance instead of pure aggregate score.

Pros:

- robust when strict pairwise preference logic is needed

Cons:

- more complex preference function tuning
- harder to explain quickly in product systems

### 7.6 Practical Selection Guide

- Need simplest fast baseline: WSM
- Need robust explainable multi-criteria ranking: TOPSIS
- Need compromise decision support: VIKOR
- Need pairwise outranking policy: PROMETHEE or ELECTRE

---

## 8. Why TOPSIS Is a Strong Baseline

TOPSIS is frequently selected for operational ranking layers because it offers a strong balance of:

- mathematical rigor
- manageable computational cost
- explainable logic
- compatibility with user-defined weights

It is especially useful when criteria conflict and when the system must support both policy weights and user preference weights.

---

## 9. End-to-End Ranking Workflow

```text
Raw Query and Filters
  -> Candidate Alternatives
  -> Criteria Matrix Construction
  -> User Preference Capture
  -> Weight Generation (Default / Custom / CRITIC / Hybrid)
  -> Matrix Normalization
  -> Algorithm Execution (TOPSIS or Other)
  -> Ranking and Tie-break Rules
  -> Explanation Generation
  -> Final Ranked Output
```

### 9.1 Tie-Break Strategy

When two alternatives have near-equal score:

- choose one with lower cost for budget-oriented profile
- or choose one with higher trust for trust-oriented profile
- or use deterministic secondary sorting to avoid random behavior

### 9.2 Stability Rule

Use epsilon threshold for ties and near-ties:

$$
|S_a - S_b| < \epsilon
$$

This avoids unstable ordering due to tiny floating-point differences.

---

## 10. Full Worked Example with User Preference Impact

This section demonstrates exactly how rankings change when user preference changes.

### 10.1 Alternatives and Criteria

Three alternatives with four criteria:

- C1 Total Cost (cost)
- C2 Quality (benefit)
- C3 Trust (benefit)
- C4 Convenience (benefit)

Raw matrix X:

| Alternative | Cost | Quality | Trust | Convenience |
|---|---:|---:|---:|---:|
| A | 90000 | 7.5 | 0.70 | 0.60 |
| B | 120000 | 9.2 | 0.90 | 0.80 |
| C | 100000 | 8.4 | 0.82 | 0.70 |

### 10.2 TOPSIS Normalization

Vector-normalized matrix R (approx):

| Alternative | C1 | C2 | C3 | C4 |
|---|---:|---:|---:|---:|
| A | 0.4992 | 0.5158 | 0.4984 | 0.4915 |
| B | 0.6656 | 0.6328 | 0.6408 | 0.6554 |
| C | 0.5547 | 0.5777 | 0.5839 | 0.5738 |

### 10.3 User Profile 1: Budget First

Raw preference sliders:

- Cost 50
- Quality 25
- Trust 15
- Convenience 10

Normalized weights:

$$
w = [0.50, 0.25, 0.15, 0.10]
$$

TOPSIS closeness scores (approx):

- A: 0.677
- B: 0.323
- C: 0.643

Ranking:

1. A
2. C
3. B

Interpretation:

- Low cost dominates due to high user emphasis on cost.

### 10.4 User Profile 2: Quality and Trust First

Raw preference sliders:

- Cost 20
- Quality 45
- Trust 25
- Convenience 10

Normalized weights:

$$
w = [0.20, 0.45, 0.25, 0.10]
$$

TOPSIS closeness scores (approx):

- A: 0.337
- B: 0.663
- C: 0.572

Ranking:

1. B
2. C
3. A

Interpretation:

- The same dataset yields a different ranking because user preference prioritizes quality and trust.

### 10.5 Key Defense Point

Personalized ranking should change when user preference changes. If ranking never changes, personalization is not functioning.

---

## 11. Additional Example: Objective Weights with CRITIC

Suppose user does not provide preferences. The system computes objective weights from the candidate set.

### 11.1 CRITIC Logic Summary

For each criterion:

- measure variability (standard deviation)
- measure redundancy (correlation with other criteria)
- compute information content C_j
- normalize to obtain weights

### 11.2 Interpretation of Result

If a criterion has:

- high variance and low correlation with others -> weight increases
- low variance or high redundancy -> weight decreases

This gives a data-driven starting point before personalization.

---

## 12. Explanation Layer: Making Results Defensible

A ranking layer is not complete without explanation.

### 12.1 Explanation Types

1. Relative explanation

- Cheaper than average
- Higher trust than average

2. Preference-aware explanation

- Ranked high because you prioritized cost
- Ranked lower because trust was weighted heavily

3. Counterfactual explanation

- If quality weight were reduced by 20 percent, this alternative would drop from rank 1 to rank 3

### 12.2 Why Explanation Matters

- increases user trust
- supports supervisor defense
- helps debug preference-to-rank behavior

---

## 13. Edge Cases and Robustness Rules

### 13.1 Missing Criterion Values

Options:

- impute neutral default
- impute dataset median
- penalize with controlled factor

### 13.2 Zero Variance Criterion

In CRITIC:

- standard deviation becomes zero
- criterion should receive near-zero objective weight

### 13.3 Invalid Preferences

- negative weights -> reject or clamp
- all-zero weights -> fallback to default profile

### 13.4 Extreme Preference Dominance

If one criterion weight is too high, ranking may become trivial.

Guardrail:

- cap max single criterion weight or request user confirmation.

### 13.5 Empty Candidate Set

Return empty ranked list with clear reason. Do not fabricate scores.

---

## 14. Performance and Scalability of the Algorithm Layer

Let m = number of alternatives, n = number of criteria.

TOPSIS complexity:

- O(mn) for normalization and weighting
- O(mn) for ideal distance calculations
- O(m log m) for sorting final scores

CRITIC complexity:

- O(mn) for means and standard deviations
- O(n squared times m) for correlation matrix

With small n (typical business ranking n between 4 and 15), runtime is practical for real-time ranking.

Scalability strategy:

- pre-filter candidates before ranking
- cache popular preference profiles
- precompute static criteria where possible

---

## 15. Limitations and Academic Discussion

1. Weight sensitivity

- ranking can change significantly for small weight changes.

2. Normalization dependence

- different normalization methods can alter ranking outcomes.

3. Data quality dependency

- poor input features reduce ranking reliability.

4. Compensatory nature

- high score in one criterion can compensate low score in another.

5. Preference volatility

- unstable user input may create unstable ranking behavior.

Academic defense recommendation:

- acknowledge limitations explicitly
- show mitigation strategies
- justify method choice by use-case constraints

---

## 16. Recommended Extensions

1. Hybrid objective plus user weighting

$$
w^{final} = \alpha w^{user} + (1-\alpha) w^{critic}
$$

2. Session-level preference learning

- adapt weights from user interactions over time.

3. Context-aware ranking

- different ranking profiles for product categories.

4. Learning-to-rank second stage

- keep MCDM as transparent baseline and apply ML reranker after.

5. Fairness and bias monitoring

- verify no platform or seller is unfairly favored by proxy criteria.

---

## 17. Viva Questions and High-Quality Answers

### Q1. Why not sort by one field only?

Because real decisions involve conflicting criteria. Single sorting loses trade-off information and gives poor utility.

### Q2. Why MCDM?

MCDM provides a formal way to combine multiple criteria with explicit preference control and transparent mathematics.

### Q3. Why TOPSIS?

It is computationally practical, mathematically interpretable, handles cost and benefit criteria, and supports personalized weights.

### Q4. How does user preference affect ranking?

User preference changes the weight vector. The same alternatives then receive different weighted distances to ideal points, so ranking changes accordingly.

### Q5. Why normalize preferences?

To ensure scale consistency and interpretability. Normalized weights sum to 1 and represent proportional importance.

### Q6. What if user gives invalid preferences?

Apply validation and guardrails, then fallback to default or objective weights if needed.

### Q7. What does CRITIC add?

It adds objective weighting from data structure, reducing manual bias when user preference is unavailable or unreliable.

### Q8. What if two alternatives get nearly the same score?

Use epsilon tie handling and deterministic secondary criteria for stable ordering.

### Q9. Is this better than ML ranking?

For many systems, yes in early stages: it is transparent, data-efficient, and easier to defend. ML can be added later as a second-stage reranker.

### Q10. How do you prove personalization is working?

Show controlled experiments where only user weight profiles change and ranking order changes in a logically consistent way.

### Q11. What is the biggest technical risk?

Poor feature quality and unstable weight input, not the TOPSIS formula itself.

### Q12. How to keep ranking explainable?

Attach score decomposition, preference-aware reasons, and optional counterfactual statements.

---

## Final Summary

A strong ranking algorithm layer is not just a formula. It is a full decision system:

- criteria engineering
- preference modeling
- weight strategy
- scoring algorithm
- explanation and guardrails

Among practical MCDM methods, TOPSIS with robust preference handling and optional CRITIC objective weighting provides a defendable, scalable, and user-centric foundation.
