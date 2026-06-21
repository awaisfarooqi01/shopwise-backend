# ShopWise MCDM Ranking Engine: Worked Mathematical Example

This document provides a comprehensive, step-by-step mathematical guide to the Multi-Criteria Decision Making (MCDM) ranking engine implemented in the ShopWise backend. 

It walks through a complete worked example using a small sample dataset of three products. It demonstrates how raw product attributes are translated into ranking criteria, how weights are resolved, and how the **TOPSIS** algorithm determines the final ranking. It covers:
1. **Manual Weights Method** (using default system weights)
2. **Automatic Weights Method** (using the data-driven **CRITIC** algorithm)
3. **Academic & Model Validation** (proving why the results are logically and mathematically superior to simple sorting)

---

## 1. The Core Architecture & Philosophy

A simple sort by price or rating is insufficient for modern e-commerce. The best purchase decision is always a trade-off. For example, a cheap product might have terrible reviews and take two weeks to deliver, while a slightly more expensive alternative is in stock, highly rated, and delivers the next day.

ShopWise solves this by formulating search results as an MCDM problem. The engine uses **four precomputed criteria** for comparison:
1. $\text{totalCost}$ (Cost criterion: lower is better)
2. $\text{qualityIndex}$ (Benefit criterion: higher is better)
3. $\text{trust}$ (Benefit criterion: higher is better)
4. $\text{convenience}$ (Benefit criterion: higher is better)

The overall pipeline is:
$$\text{Search} \longrightarrow \text{Filter \& Limit } (\le 200) \longrightarrow \text{Build Decision Matrix} \longrightarrow \text{Resolve Weights} \longrightarrow \text{Vector Normalization} \longrightarrow \text{TOPSIS Closeness} \longrightarrow \text{Rank \& Explain}$$

---

## 2. The Sample Dataset

Let's assume a user searches for *"laptop"* and the database returns three candidate products. We extract only the properties used by our ranking formulas:

| Attribute | Laptop A (Budget Master) | Laptop B (Pro Performer) | Laptop C (Value Renewed) |
| :--- | :--- | :--- | :--- |
| **Description** | Low-cost entry laptop | High-end workstation | Refurbished budget laptop |
| **Price** | $55,000\text{ PKR}$ | $90,000\text{ PKR}$ | $70,000\text{ PKR}$ |
| **Sale Price** | $50,000\text{ PKR}$ | $85,000\text{ PKR}$ | $70,000\text{ PKR}$ (No sale) |
| **Shipping Cost** | $500\text{ PKR}$ | $0\text{ PKR}$ (Free shipping) | $1,000\text{ PKR}$ |
| **Average Rating** | $4.2 / 5$ | $4.7 / 5$ | $4.0 / 5$ |
| **Review Count** | $25$ | $150$ | $10$ |
| **Positive Sentiment %** | $80\%$ | $95\%$ | $60\%$ |
| **Condition** | `"new"` | `"new"` | `"refurbished"` |
| **Platform Trust Score** | $0.80$ (e.g., PriceOye) | $0.90$ (e.g., Daraz Mall) | $0.60$ (e.g., local vendor) |
| **Delivery Time String** | `"3-5 days"` | `"next day"` | `"7 days"` |
| **Availability** | `"in stock"` | `"in stock"` | `"out of stock"` |

---

## 3. Step 1: Precomputing Criteria Values

Before applying TOPSIS or CRITIC, the raw product details are converted into our four criteria using the backend formulas.

### 3.1 Criterion 1: $\text{totalCost}$ (Minimize)
The cost represents the total purchase cost:
$$\text{totalCost} = \min(\text{sale\_price}, \text{price}) + \text{shipping\_cost}$$
*   **Laptop A:** $50,000 + 500 = \mathbf{50,500}$
*   **Laptop B:** $85,000 + 0 = \mathbf{85,000}$
*   **Laptop C:** $70,000 + 1,000 = \mathbf{71,000}$

### 3.2 Criterion 2: $\text{qualityIndex}$ (Maximize)
The quality index combines product ratings and review credibility:
$$\text{qualityIndex} = \left(\frac{\text{rating}}{5} \times 0.5\right) + \left(\frac{\ln(\text{review\_count} + 1)}{10} \times 0.2\right) + \left(\frac{\text{positive\_percent}}{100} \times 0.3\right)$$
*Natural logarithm ($\ln$) is used to damp the growth of review counts so that massive review volumes do not linearly inflate quality scores.*

*   **Laptop A:**
    $$\text{qualityIndex}_A = \left(\frac{4.2}{5} \times 0.5\right) + \left(\frac{\ln(25 + 1)}{10} \times 0.2\right) + \left(\frac{80}{100} \times 0.3\right)$$
    $$\text{qualityIndex}_A = 0.420 + \left(\frac{3.258097}{10} \times 0.2\right) + 0.240 = 0.420 + 0.065162 + 0.240 = \mathbf{0.725162}$$
*   **Laptop B:**
    $$\text{qualityIndex}_B = \left(\frac{4.7}{5} \times 0.5\right) + \left(\frac{\ln(150 + 1)}{10} \times 0.2\right) + \left(\frac{95}{100} \times 0.3\right)$$
    $$\text{qualityIndex}_B = 0.470 + \left(\frac{5.017280}{10} \times 0.2\right) + 0.285 = 0.470 + 0.100346 + 0.285 = \mathbf{0.855346}$$
*   **Laptop C:**
    $$\text{qualityIndex}_C = \left(\frac{4.0}{5} \times 0.5\right) + \left(\frac{\ln(10 + 1)}{10} \times 0.2\right) + \left(\frac{60}{100} \times 0.3\right)$$
    $$\text{qualityIndex}_C = 0.400 + \left(\frac{2.397895}{10} \times 0.2\right) + 0.180 = 0.400 + 0.047958 + 0.180 = \mathbf{0.627958}$$

### 3.3 Criterion 3: $\text{trust}$ (Maximize)
The trust score evaluates seller and product transaction security:
$$\text{trust} = \left(\min\left(\frac{\text{review\_count}}{100}, 1\right) \times 0.4\right) + (\text{condition\_score} \times 0.2) + \left(\frac{\text{positive\_percent}}{100} \times 0.2\right) + (\text{platform\_trust} \times 0.2)$$
*Where $\text{condition\_score} = 1.0$ for `"new"`, and $0.6$ for refurbished/used.*

*   **Laptop A:**
    $$\text{trust}_A = \left(\min\left(\frac{25}{100}, 1\right) \times 0.4\right) + (1.0 \times 0.2) + \left(\frac{80}{100} \times 0.2\right) + (0.80 \times 0.2)$$
    $$\text{trust}_A = (0.25 \times 0.4) + 0.20 + 0.16 + 0.16 = 0.10 + 0.20 + 0.16 + 0.16 = \mathbf{0.620000}$$
*   **Laptop B:**
    $$\text{trust}_B = \left(\min\left(\frac{150}{100}, 1\right) \times 0.4\right) + (1.0 \times 0.2) + \left(\frac{95}{100} \times 0.2\right) + (0.90 \times 0.2)$$
    $$\text{trust}_B = (1.0 \times 0.4) + 0.20 + 0.19 + 0.18 = 0.40 + 0.20 + 0.19 + 0.18 = \mathbf{0.970000}$$
*   **Laptop C:**
    $$\text{trust}_C = \left(\min\left(\frac{10}{100}, 1\right) \times 0.4\right) + (0.6 \times 0.2) + \left(\frac{60}{100} \times 0.2\right) + (0.60 \times 0.2)$$
    $$\text{trust}_C = (0.10 \times 0.4) + 0.12 + 0.12 + 0.12 = 0.04 + 0.12 + 0.12 + 0.12 = \mathbf{0.400000}$$

### 3.4 Criterion 4: $\text{convenience}$ (Maximize)
Convenience evaluates fast delivery and availability:
$$\text{convenience} = \left(\frac{1}{\text{delivery\_days}} \times 0.6\right) + (\text{stock\_score} \times 0.4)$$
*Where $\text{stock\_score} = 1.0$ if `"in stock"` or `"in\_stock"`, else $0.5$. Delivery days are parsed as:*
*   `"3-5 days"` $\rightarrow (3+5)/2 = 4\text{ days}$
*   `"next day"` $\rightarrow 2\text{ days}$ (Per `_parseDeliveryDays()` implementation config)
*   `"7 days"` $\rightarrow 7\text{ days}$

*   **Laptop A:**
    $$\text{convenience}_A = \left(\frac{1}{4} \times 0.6\right) + (1.0 \times 0.4) = 0.15 + 0.40 = \mathbf{0.550000}$$
*   **Laptop B:**
    $$\text{convenience}_B = \left(\frac{1}{2} \times 0.6\right) + (1.0 \times 0.4) = 0.30 + 0.40 = \mathbf{0.700000}$$
*   **Laptop C:**
    $$\text{convenience}_C = \left(\frac{1}{7} \times 0.6\right) + (0.5 \times 0.4) \approx 0.085714 + 0.20 = \mathbf{0.285714}$$

---

## 4. Step 2: The Initial Decision Matrix ($X$)

Arranging our calculated values into a matrix where rows are alternatives (products) and columns are criteria:

$$X = \begin{pmatrix}
50500.0 & 0.725162 & 0.620000 & 0.550000 \\
85000.0 & 0.855346 & 0.970000 & 0.700000 \\
71000.0 & 0.627958 & 0.400000 & 0.285714
\end{pmatrix}$$

Columns represent:
1.  **totalCost** (Cost, Minimize)
2.  **qualityIndex** (Benefit, Maximize)
3.  **trust** (Benefit, Maximize)
4.  **convenience** (Benefit, Maximize)

---

## 5. Path A: Manual Weight Assignment (Default Weights)

In this path, weights are assigned manually according to ShopWise’s default balanced profile. These reflect typical customer preferences, where price has the highest priority:
*   $\text{totalCost} = 0.40$
*   $\text{qualityIndex} = 0.30$
*   $\text{trust} = 0.20$
*   $\text{convenience} = 0.10$

Note that these weights are normalized ($0.4 + 0.3 + 0.2 + 0.1 = 1.0$). If weights are provided as raw integer preferences (e.g. $w = [5, 3, 2, 0]$), they are normalized via division by their sum:
$$w_j = \frac{\text{raw\_weight}_j}{\sum_{k=1}^n \text{raw\_weight}_k}$$

### TOPSIS Step 1: Vector Normalization
We normalize columns to strip away unit differences (comparing PKR in tens of thousands directly against decimal indices).
We calculate the quadratic sum denominator for each column $j$:
$$\text{Denom}_j = \sqrt{\sum_{i=1}^{m} x_{ij}^2}$$

*   **Denominator Cost ($j=1$):**
    $$\text{Denom}_{\text{Cost}} = \sqrt{50500^2 + 85000^2 + 71000^2} = \sqrt{2550250000 + 7225000000 + 5041000000} \approx \mathbf{121722.019372}$$
*   **Denominator Quality ($j=2$):**
    $$\text{Denom}_{\text{Quality}} = \sqrt{0.725162^2 + 0.855346^2 + 0.627958^2} = \sqrt{0.525860 + 0.731617 + 0.394331} \approx \mathbf{1.285226}$$
*   **Denominator Trust ($j=3$):**
    $$\text{Denom}_{\text{Trust}} = \sqrt{0.620000^2 + 0.970000^2 + 0.400000^2} = \sqrt{0.384400 + 0.940900 + 0.160000} \approx \mathbf{1.218729}$$
*   **Denominator Convenience ($j=4$):**
    $$\text{Denom}_{\text{Conv}} = \sqrt{0.550000^2 + 0.700000^2 + 0.285714^2} = \sqrt{0.302500 + 0.490000 + 0.081633} \approx \mathbf{0.934951}$$

We divide each element $x_{ij}$ of the decision matrix by its corresponding column denominator $\text{Denom}_j$ to construct the normalized matrix $R$:
$$r_{ij} = \frac{x_{ij}}{\text{Denom}_j}$$

The individual elements are computed as follows:
*   **Cost Normalization ($j=1$):**
    *   $r_{1,1} = \frac{50500.0}{121722.019372} \approx \mathbf{0.414880}$ (Laptop A)
    *   $r_{2,1} = \frac{85000.0}{121722.019372} \approx \mathbf{0.698312}$ (Laptop B)
    *   $r_{3,1} = \frac{71000.0}{121722.019372} \approx \mathbf{0.583296}$ (Laptop C)
*   **Quality Normalization ($j=2$):**
    *   $r_{1,2} = \frac{0.725162}{1.285226} \approx \mathbf{0.564229}$ (Laptop A)
    *   $r_{2,2} = \frac{0.855346}{1.285226} \approx \mathbf{0.665521}$ (Laptop B)
    *   $r_{3,2} = \frac{0.627958}{1.285226} \approx \mathbf{0.488597}$ (Laptop C)
*   **Trust Normalization ($j=3$):**
    *   $r_{1,3} = \frac{0.620000}{1.218729} \approx \mathbf{0.508727}$ (Laptop A)
    *   $r_{2,3} = \frac{0.970000}{1.218729} \approx \mathbf{0.795911}$ (Laptop B)
    *   $r_{3,3} = \frac{0.400000}{1.218729} \approx \mathbf{0.328211}$ (Laptop C)
*   **Convenience Normalization ($j=4$):**
    *   $r_{1,4} = \frac{0.550000}{0.934951} \approx \mathbf{0.588266}$ (Laptop A)
    *   $r_{2,4} = \frac{0.700000}{0.934951} \approx \mathbf{0.748703}$ (Laptop B)
    *   $r_{3,4} = \frac{0.285714}{0.934951} \approx \mathbf{0.305593}$ (Laptop C)

Putting these together gives the normalized decision matrix $R$:
$$R = \begin{pmatrix}
0.414880 & 0.564229 & 0.508727 & 0.588266 \\
0.698312 & 0.665521 & 0.795911 & 0.748703 \\
0.583296 & 0.488597 & 0.328211 & 0.305593
\end{pmatrix}$$
*Notice that every value in the matrix is now in a comparable range ($0.3$ to $0.8$), regardless of the original unit.*

### TOPSIS Step 2: Apply Weights
We multiply the normalized matrix $R$ by our weights $W = [0.4, 0.3, 0.2, 0.1]$ to get the weighted normalized matrix $V$:
$$v_{ij} = r_{ij} \times w_j$$

*   **Laptop A (Budget Master):**
    *   Cost: $0.414880 \times 0.4 = \mathbf{0.165952}$
    *   Quality: $0.564229 \times 0.3 = \mathbf{0.169269}$
    *   Trust: $0.508727 \times 0.2 = \mathbf{0.101745}$
    *   Convenience: $0.588266 \times 0.1 = \mathbf{0.058827}$
*   **Laptop B (Pro Performer):**
    *   Cost: $0.698312 \times 0.4 = \mathbf{0.279325}$
    *   Quality: $0.665521 \times 0.3 = \mathbf{0.199656}$
    *   Trust: $0.795911 \times 0.2 = \mathbf{0.159182}$
    *   Convenience: $0.748703 \times 0.1 = \mathbf{0.074870}$
*   **Laptop C (Value Renewed):**
    *   Cost: $0.583296 \times 0.4 = \mathbf{0.233319}$
    *   Quality: $0.488597 \times 0.3 = \mathbf{0.146579}$
    *   Trust: $0.328211 \times 0.2 = \mathbf{0.065642}$
    *   Convenience: $0.305593 \times 0.1 = \mathbf{0.030559}$

$$V = \begin{pmatrix}
0.165952 & 0.169269 & 0.101745 & 0.058827 \\
0.279325 & 0.199656 & 0.159182 & 0.074870 \\
0.233319 & 0.146579 & 0.065642 & 0.030559
\end{pmatrix}$$

### TOPSIS Step 3: Determine Ideal Best ($V^+$) and Ideal Worst ($V^-$) Solutions
*   For **cost criteria** (lower is better): $v^+_j = \min_i(v_{ij})$ and $v^-_j = \max_i(v_{ij})$.
*   For **benefit criteria** (higher is better): $v^+_j = \max_i(v_{ij})$ and $v^-_j = \min_i(v_{ij})$.

*   **Cost Column:**
    *   $v^+_{\text{Cost}} = \min(0.165952, 0.279325, 0.233319) = \mathbf{0.165952}$ (Laptop A is cheapest)
    *   $v^-_{\text{Cost}} = \max(0.165952, 0.279325, 0.233319) = \mathbf{0.279325}$ (Laptop B is most expensive)
*   **Quality Column:**
    *   $v^+_{\text{Quality}} = \max(0.169269, 0.199656, 0.146579) = \mathbf{0.199656}$ (Laptop B is highest quality)
    *   $v^-_{\text{Quality}} = \min(0.169269, 0.199656, 0.146579) = \mathbf{0.146579}$ (Laptop C is lowest quality)
*   **Trust Column:**
    *   $v^+_{\text{Trust}} = \max(0.101745, 0.159182, 0.065642) = \mathbf{0.159182}$ (Laptop B is most trusted)
    *   $v^-_{\text{Trust}} = \min(0.101745, 0.159182, 0.065642) = \mathbf{0.065642}$ (Laptop C is least trusted)
*   **Convenience Column:**
    *   $v^+_{\text{Conv}} = \max(0.058827, 0.074870, 0.030559) = \mathbf{0.074870}$ (Laptop B is most convenient)
    *   $v^-_{\text{Conv}} = \min(0.058827, 0.074870, 0.030559) = \mathbf{0.030559}$ (Laptop C is least convenient)

$$V^+ = [0.165952, 0.199656, 0.159182, 0.074870]$$
$$V^- = [0.279325, 0.146579, 0.065642, 0.030559]$$

### TOPSIS Step 4: Calculate Distance to Ideal Best ($S^+$) and Worst ($S^-$)
We calculate the Euclidean distance of each product's row in $V$ to $V^+$ and $V^-$.
$$S_i^+ = \sqrt{\sum_{j=1}^{n} (v_{ij} - v_j^+)^2}$$
$$S_i^- = \sqrt{\sum_{j=1}^{n} (v_{ij} - v_j^-)^2}$$

#### Laptop A:
*   **Distance to Best ($S^+_A$):**
    $$S^+_A = \sqrt{(0.165952 - 0.165952)^2 + (0.169269 - 0.199656)^2 + (0.101745 - 0.159182)^2 + (0.058827 - 0.074870)^2}$$
    $$S^+_A = \sqrt{0.0^2 + (-0.030387)^2 + (-0.057437)^2 + (-0.016043)^2}$$
    $$S^+_A = \sqrt{0.0 + 0.000923 + 0.003299 + 0.000257} = \sqrt{0.004479} \approx \mathbf{0.066931}$$
*   **Distance to Worst ($S^-_A$):**
    $$S^-_A = \sqrt{(0.165952 - 0.279325)^2 + (0.169269 - 0.146579)^2 + (0.101745 - 0.065642)^2 + (0.058827 - 0.030559)^2}$$
    $$S^-_A = \sqrt{(-0.113373)^2 + 0.022690^2 + 0.036103^2 + 0.028268^2}$$
    $$S^-_A = \sqrt{0.012853 + 0.000515 + 0.001303 + 0.000799} = \sqrt{0.015470} \approx \mathbf{0.124381}$$

#### Laptop B:
*   **Distance to Best ($S^+_B$):**
    $$S^+_B = \sqrt{(0.279325 - 0.165952)^2 + (0.199656 - 0.199656)^2 + (0.159182 - 0.159182)^2 + (0.074870 - 0.074870)^2}$$
    $$S^+_B = \sqrt{0.113373^2 + 0.0^2 + 0.0^2 + 0.0^2}$$
    $$S^+_B = \sqrt{0.012853} \approx \mathbf{0.113373}$$
*   **Distance to Worst ($S^-_B$):**
    $$S^-_B = \sqrt{(0.279325 - 0.279325)^2 + (0.199656 - 0.146579)^2 + (0.159182 - 0.065642)^2 + (0.074870 - 0.030559)^2}$$
    $$S^-_B = \sqrt{0.0^2 + 0.053077^2 + 0.093540^2 + 0.044311^2}$$
    $$S^-_B = \sqrt{0.0 + 0.002817 + 0.008750 + 0.001963} = \sqrt{0.013530} \approx \mathbf{0.116320}$$

#### Laptop C:
*   **Distance to Best ($S^+_C$):**
    $$S^+_C = \sqrt{(0.233319 - 0.165952)^2 + (0.146579 - 0.199656)^2 + (0.065642 - 0.159182)^2 + (0.030559 - 0.074870)^2}$$
    $$S^+_C = \sqrt{0.067367^2 + (-0.053077)^2 + (-0.093540)^2 + (-0.044311)^2}$$
    $$S^+_C = \sqrt{0.004538 + 0.002817 + 0.008750 + 0.001963} = \sqrt{0.018068} \approx \mathbf{0.134420}$$
*   **Distance to Worst ($S^-_C$):**
    $$S^-_C = \sqrt{(0.233319 - 0.279325)^2 + (0.146579 - 0.146579)^2 + (0.065642 - 0.065642)^2 + (0.030559 - 0.030559)^2}$$
    $$S^-_C = \sqrt{(-0.046006)^2 + 0.0^2 + 0.0^2 + 0.0^2}$$
    $$S^-_C = \sqrt{0.002117} \approx \mathbf{0.046006}$$

### TOPSIS Step 5: Calculate Closeness Coefficient ($P_i$)
The relative closeness coefficient represents the final score (0 to 1).
$$P_i = \frac{S_i^-}{S_i^+ + S_i^-}$$

*   **Laptop A (Budget Master):**
    $$P_A = \frac{0.124381}{0.066931 + 0.124381} \approx \mathbf{0.650147}$$
*   **Laptop B (Pro Performer):**
    $$P_B = \frac{0.116320}{0.113373 + 0.116320} \approx \mathbf{0.506416}$$
*   **Laptop C (Value Renewed):**
    $$P_C = \frac{0.046006}{0.134420 + 0.046006} \approx \mathbf{0.254988}$$

### Manual Weights Final Ranks
$$\mathbf{Laptop\ A\ (0.650147) > Laptop\ B\ (0.506416) > Laptop\ C\ (0.254988)}$$

---

## 6. Path B: Automatic Weight Assignment (CRITIC Weights with Scaling)

CRITIC calculates weights objectively based on standard deviation (variance/information) and correlation (redundancy) between criteria. To prevent columns with large raw units (like Cost in PKR) from dominating standard deviations, columns are **Min-Max Normalized** into a common $[0, 1]$ scale prior to weight calculation.

### CRITIC Step 1: Min-Max Normalized Matrix ($X'$)
Using our initial decision matrix, we scale each column to $[0, 1]$.
*   For **Cost (j=0)** (minimize): 
    $$x'_{i, 0} = \frac{x_0^{\max} - x_{i, 0}}{x_0^{\max} - x_0^{\min}}$$
*   For **Benefits (j=1,2,3)** (maximize): 
    $$x'_{i, j} = \frac{x_{i, j} - x_j^{\min}}{x_j^{\max} - x_j^{\min}}$$

Applying this scaling to each product for every criterion yields the following detailed calculations:
*   **Criterion 1: Cost (Minimize, Min = $50,500$, Max = $85,000$, Range = $34,500$):**
    *   **Laptop A ($50,500$):** $x'_{1, 0} = \frac{85,000 - 50,500}{85,000 - 50,500} = \frac{34,500}{34,500} = \mathbf{1.000000}$ (Best/Cheapest)
    *   **Laptop B ($85,000$):** $x'_{2, 0} = \frac{85,000 - 85,000}{85,000 - 50,500} = \frac{0}{34,500} = \mathbf{0.000000}$ (Worst/Most Expensive)
    *   **Laptop C ($71,000$):** $x'_{3, 0} = \frac{85,000 - 71,000}{85,000 - 50,500} = \frac{14,000}{34,500} \approx \mathbf{0.405797}$
*   **Criterion 2: Quality (Maximize, Min = $0.627958$, Max = $0.855346$, Range = $0.227388$):**
    *   **Laptop A ($0.725162$):** $x'_{1, 1} = \frac{0.725162 - 0.627958}{0.855346 - 0.627958} = \frac{0.097204}{0.227388} \approx \mathbf{0.427481}$
    *   **Laptop B ($0.855346$):** $x'_{2, 1} = \frac{0.855346 - 0.627958}{0.855346 - 0.627958} = \frac{0.227388}{0.227388} = \mathbf{1.000000}$ (Best Quality)
    *   **Laptop C ($0.627958$):** $x'_{3, 1} = \frac{0.627958 - 0.627958}{0.855346 - 0.627958} = \frac{0}{0.227388} = \mathbf{0.000000}$ (Worst Quality)
*   **Criterion 3: Trust (Maximize, Min = $0.400000$, Max = $0.970000$, Range = $0.570000$):**
    *   **Laptop A ($0.620000$):** $x'_{1, 2} = \frac{0.620000 - 0.400000}{0.970000 - 0.400000} = \frac{0.220000}{0.570000} \approx \mathbf{0.385965}$
    *   **Laptop B ($0.970000$):** $x'_{2, 2} = \frac{0.970000 - 0.400000}{0.970000 - 0.400000} = \frac{0.570000}{0.570000} = \mathbf{1.000000}$ (Best Trust)
    *   **Laptop C ($0.400000$):** $x'_{3, 2} = \frac{0.400000 - 0.400000}{0.970000 - 0.400000} = \frac{0}{0.570000} = \mathbf{0.000000}$ (Worst Trust)
*   **Criterion 4: Convenience (Maximize, Min = $0.285714$, Max = $0.700000$, Range = $0.414286$):**
    *   **Laptop A ($0.550000$):** $x'_{1, 3} = \frac{0.550000 - 0.285714}{0.700000 - 0.285714} = \frac{0.264286}{0.414286} \approx \mathbf{0.637931}$
    *   **Laptop B ($0.700000$):** $x'_{2, 3} = \frac{0.700000 - 0.285714}{0.700000 - 0.285714} = \frac{0.414286}{0.414286} = \mathbf{1.000000}$ (Best Convenience)
    *   **Laptop C ($0.285714$):** $x'_{3, 3} = \frac{0.285714 - 0.285714}{0.700000 - 0.285714} = \frac{0}{0.414286} = \mathbf{0.000000}$ (Worst Convenience)

Applying this to all criteria columns yields the scaled decision matrix $X'$:
$$X' = \begin{pmatrix}
1.000000 & 0.427481 & 0.385965 & 0.637931 \\
0.000000 & 1.000000 & 1.000000 & 1.000000 \\
0.405797 & 0.000000 & 0.000000 & 0.000000
\end{pmatrix}$$

### CRITIC Step 2: Compute Column Means ($\mu'$) on Scaled Matrix
$$\mu'_j = \frac{1}{m} \sum_{i=1}^{m} x'_{ij}$$
*   **Mean Cost ($\mu'_1$):** $(1.000000 + 0.000000 + 0.405797) / 3 \approx \mathbf{0.468599}$
*   **Mean Quality ($\mu'_2$):** $(0.427481 + 1.000000 + 0.000000) / 3 \approx \mathbf{0.475827}$
*   **Mean Trust ($\mu'_3$):** $(0.385965 + 1.000000 + 0.000000) / 3 \approx \mathbf{0.461988}$
*   **Mean Convenience ($\mu'_4$):** $(0.637931 + 1.000000 + 0.000000) / 3 \approx \mathbf{0.545977}$

### CRITIC Step 3: Compute Column Standard Deviations ($\sigma'$) on Scaled Matrix
Using population standard deviation:
$$\sigma'_j = \sqrt{\frac{1}{m} \sum_{i=1}^{m} (x'_{ij} - \mu'_j)^2}$$

*   **Cost $\sigma'_1$:** 
    $$\sigma'_1 = \sqrt{\frac{(1.0 - 0.468599)^2 + (0.0 - 0.468599)^2 + (0.405797 - 0.468599)^2}{3}}$$
    $$\sigma'_1 = \sqrt{\frac{0.531401^2 + (-0.468599)^2 + (-0.062802)^2}{3}}$$
    $$\sigma'_1 = \sqrt{\frac{0.282387 + 0.219585 + 0.003944}{3}} = \sqrt{\frac{0.505916}{3}} \approx \mathbf{0.410656}$$
*   **Quality $\sigma'_2$:** 
    $$\sigma'_2 = \sqrt{\frac{(0.427481 - 0.475827)^2 + (1.0 - 0.475827)^2 + (0.0 - 0.475827)^2}{3}}$$
    $$\sigma'_2 = \sqrt{\frac{(-0.048346)^2 + 0.524173^2 + (-0.475827)^2}{3}}$$
    $$\sigma'_2 = \sqrt{\frac{0.002337 + 0.274757 + 0.226411}{3}} = \sqrt{\frac{0.503505}{3}} \approx \mathbf{0.409677}$$
*   **Trust $\sigma'_3$:** 
    $$\sigma'_3 = \sqrt{\frac{(0.385965 - 0.461988)^2 + (1.0 - 0.461988)^2 + (0.0 - 0.461988)^2}{3}}$$
    $$\sigma'_3 = \sqrt{\frac{(-0.076023)^2 + 0.538012^2 + (-0.461988)^2}{3}}$$
    $$\sigma'_3 = \sqrt{\frac{0.005780 + 0.289457 + 0.213433}{3}} = \sqrt{\frac{0.508670}{3}} \approx \mathbf{0.411772}$$
*   **Convenience $\sigma'_4$:** 
    $$\sigma'_4 = \sqrt{\frac{(0.637931 - 0.545977)^2 + (1.0 - 0.545977)^2 + (0.0 - 0.545977)^2}{3}}$$
    $$\sigma'_4 = \sqrt{\frac{0.091954^2 + 0.454023^2 + (-0.545977)^2}{3}}$$
    $$\sigma'_4 = \sqrt{\frac{0.008456 + 0.206137 + 0.298091}{3}} = \sqrt{\frac{0.512684}{3}} \approx \mathbf{0.413394}$$

> [!NOTE]
> **Mathematical Note: Why are Standard Deviations similar here, and how do they behave in production?**
>
> In this worked example containing exactly $m=3$ products, Min-Max scaling maps each column's minimum to $0.0$ and maximum to $1.0$. This leaves only one degree of freedom per column—the scaled position of the middle product $x \in [0, 1]$.
> 
> Mathematically, the standard deviation of any three numbers $\{0.0, x, 1.0\}$ is strictly a function of $x$:
> $$\sigma = \sqrt{\frac{2}{9}(x^2 - x + 1)}$$
> 
> Because this function is bounded for all $x \in [0, 1]$:
> *   **Minimum possible standard deviation:** $\sigma \approx 0.408248$ (when the middle point $x = 0.5$ is perfectly centered).
> *   **Maximum possible standard deviation:** $\sigma \approx 0.471405$ (when the middle point $x = 0.0$ or $x = 1.0$ is identical to a boundary).
>
> In our example, the middle values ($0.406, 0.427, 0.386, 0.638$) are all near the center, which mathematically forces the standard deviations to cluster tightly around $0.41$.
>
> **In Production (Large Datasets, e.g., $m = 50$ or $100$ products):**
> This constraint does not apply. If a criterion has very little differentiation (e.g., all laptops have a rating of $4.5/5$ except one outlier at $3.0$ and one at $5.0$), the scaled ratings will cluster heavily near $1.0$, resulting in a very low standard deviation (e.g., $\sigma \approx 0.05$). Conversely, if criteria values are widely distributed, the standard deviation will be much larger (e.g., $\sigma \approx 0.30$). CRITIC leverages this variance difference to assign weights dynamically.

---

### CRITIC Step 4: Compute Pearson Correlation Matrix ($R_{\text{corr}}$)

Pearson correlation measures the statistical relationship and degree of redundancy between any two criteria columns. The calculation is broken down into sub-formulas below:

#### 1. Core Pearson Correlation Formula
For any two criteria $j$ and $k$, the correlation coefficient $r_{jk}$ is defined as:
$$r_{jk} = \frac{\text{Covariance}(j, k)}{\sigma'_j \times \sigma'_k}$$

#### 2. Sub-Formulas
*   **Covariance between Criterion $j$ and $k$ (Numerator):**
    $$\text{Covariance}(j, k) = \frac{1}{m} \sum_{i=1}^m (x'_{ij} - \mu'_j)(x'_{ik} - \mu'_k)$$
*   **Standard Deviation of Criterion $j$ (Denominator Term 1):**
    $$\sigma'_j = \sqrt{\frac{1}{m} \sum_{i=1}^m (x'_{ij} - \mu'_j)^2}$$
*   **Standard Deviation of Criterion $k$ (Denominator Term 2):**
    $$\sigma'_k = \sqrt{\frac{1}{m} \sum_{i=1}^m (x'_{ik} - \mu'_k)^2}$$

---

#### 3. What do the terms mean mathematically?
*   **$x'_{ij}$ and $x'_{ik}$ (Individual Scaled Scores):** The normalized criteria values for a specific product $i$ on criteria $j$ and $k$.
*   **$\mu'_j$ and $\mu'_k$ (Means):** The average scaled values of criteria $j$ and $k$ across all products in the search results.
*   **$(x'_{ij} - \mu'_j)$ (Deviation from the Mean):** This represents how much a specific product deviates from the average performance. A positive deviation means "above average" and a negative deviation means "below average."
*   **$(x'_{ij} - \mu'_j)(x'_{ik} - \mu'_k)$ (Product of Deviations):** Determines if the two criteria move together for product $i$. If both criteria are above average (positive $\times$ positive) or both are below average (negative $\times$ negative), the product is positive. If they move in opposite directions, the product is negative.
*   **$\text{Covariance}(j, k)$:** The average product of deviations. It indicates whether two criteria tend to increase together (positive covariance) or decrease together (negative covariance).
*   **$\sigma'_j \times \sigma'_k$ (Normalization Factor):** Scales the covariance value so that the resulting correlation $r_{jk}$ is independent of measurement scales and bounded strictly between $-1.0$ and $+1.0$.

---

#### 4. How to interpret the Correlation Coefficient ($r_{jk}$)?
*   **Positive Correlation ($r_{jk} \approx +1.0$):** Indicates high redundancy. If one criterion score is high, the other is almost certainly high (e.g., in our example, Quality, Trust, and Convenience have $r \ge 0.95$). CRITIC identifies this redundancy and dynamically reduces their weights so we do not "double-count" the same underlying positive attributes.
*   **No Correlation ($r_{jk} \approx 0.0$):** Indicates criteria are completely independent. Each provides unique, non-overlapping information to the ranking engine.
*   **Negative Correlation ($r_{jk} \approx -1.0$):** Indicates a trade-off. As one criterion increases, the other decreases (e.g., Cost vs. Quality having $r \approx -0.478$). These represent the essential trade-offs that the ranking engine resolves.

---

#### Deviations from the Mean for each Product and Criterion
Let $d_{i, j} = x'_{i, j} - \mu'_j$ be the deviation of product $i$ on criterion $j$. The deviations are:
*   **Cost ($j=1$):**
    *   $d_{1, 1} = 1.000000 - 0.468599 = \mathbf{0.531401}$ (Laptop A)
    *   $d_{2, 1} = 0.000000 - 0.468599 = \mathbf{-0.468599}$ (Laptop B)
    *   $d_{3, 1} = 0.405797 - 0.468599 = \mathbf{-0.062802}$ (Laptop C)
*   **Quality ($j=2$):**
    *   $d_{1, 2} = 0.427481 - 0.475827 = \mathbf{-0.048346}$ (Laptop A)
    *   $d_{2, 2} = 1.000000 - 0.475827 = \mathbf{0.524173}$ (Laptop B)
    *   $d_{3, 2} = 0.000000 - 0.475827 = \mathbf{-0.475827}$ (Laptop C)
*   **Trust ($j=3$):**
    *   $d_{1, 3} = 0.385965 - 0.461988 = \mathbf{-0.076023}$ (Laptop A)
    *   $d_{2, 3} = 1.000000 - 0.461988 = \mathbf{0.538012}$ (Laptop B)
    *   $d_{3, 3} = 0.000000 - 0.461988 = \mathbf{-0.461988}$ (Laptop C)
*   **Convenience ($j=4$):**
    *   $d_{1, 4} = 0.637931 - 0.545977 = \mathbf{0.091954}$ (Laptop A)
    *   $d_{2, 4} = 1.000000 - 0.545977 = \mathbf{0.454023}$ (Laptop B)
    *   $d_{3, 4} = 0.000000 - 0.545977 = \mathbf{-0.545977}$ (Laptop C)

Now we compute the Pearson correlation coefficient $r_{jk}$ for every pair of criteria using the formula:
$$r_{jk} = \frac{\text{Covariance}(j, k)}{\sigma'_j \times \sigma'_k} = \frac{\frac{1}{m}\sum_{i=1}^m d_{i, j}d_{i, k}}{\sigma'_j \times \sigma'_k}$$

#### 1. Correlation $r_{12}$ (Cost vs. Quality)
*   **Deviation Product Sum:** $(0.531401 \times -0.048346) + (-0.468599 \times 0.524173) + (-0.062802 \times -0.475827)$
    $$\text{Sum} = -0.025691 - 0.245627 + 0.029883 = -0.241435$$
*   **Covariance:** $-0.241435 / 3 = -0.080478$
*   **Correlation $r_{12}$:**
    $$r_{12} = \frac{-0.080478}{0.410656 \times 0.409677} = \frac{-0.080478}{0.168236} \approx \mathbf{-0.478364}$$

#### 2. Correlation $r_{13}$ (Cost vs. Trust)
*   **Deviation Product Sum:** $(0.531401 \times -0.076023) + (-0.468599 \times 0.538012) + (-0.062802 \times -0.461988)$
    $$\text{Sum} = -0.040399 - 0.252112 + 0.029014 = -0.263497$$
*   **Covariance:** $-0.263497 / 3 = -0.087832$
*   **Correlation $r_{13}$:**
    $$r_{13} = \frac{-0.087832}{0.410656 \times 0.411772} = \frac{-0.087832}{0.169097} \approx \mathbf{-0.519420}$$

#### 3. Correlation $r_{14}$ (Cost vs. Convenience)
*   **Deviation Product Sum:** $(0.531401 \times 0.091954) + (-0.468599 \times 0.454023) + (-0.062802 \times -0.545977)$
    $$\text{Sum} = 0.048864 - 0.212755 + 0.034288 = -0.129603$$
*   **Covariance:** $-0.129603 / 3 = -0.043201$
*   **Correlation $r_{14}$:**
    $$r_{14} = \frac{-0.043201}{0.410656 \times 0.413394} = \frac{-0.043201}{0.169762} \approx \mathbf{-0.254476}$$

#### 4. Correlation $r_{23}$ (Quality vs. Trust)
*   **Deviation Product Sum:** $(-0.048346 \times -0.076023) + (0.524173 \times 0.538012) + (-0.475827 \times -0.461988)$
    $$\text{Sum} = 0.003675 + 0.282011 + 0.219826 = 0.505512$$
*   **Covariance:** $0.505512 / 3 = 0.168504$
*   **Correlation $r_{23}$:**
    $$r_{23} = \frac{0.168504}{0.409677 \times 0.411772} = \frac{0.168504}{0.168694} \approx \mathbf{0.998878}$$

#### 5. Correlation $r_{24}$ (Quality vs. Convenience)
*   **Deviation Product Sum:** $(-0.048346 \times 0.091954) + (0.524173 \times 0.454023) + (-0.475827 \times -0.545977)$
    $$\text{Sum} = -0.004446 + 0.237987 + 0.259791 = 0.493332$$
*   **Covariance:** $0.493332 / 3 = 0.164444$
*   **Correlation $r_{24}$:**
    $$r_{24} = \frac{0.164444}{0.409677 \times 0.413394} = \frac{0.164444}{0.169358} \approx \mathbf{0.970984}$$

#### 6. Correlation $r_{34}$ (Trust vs. Convenience)
*   **Deviation Product Sum:** $(-0.076023 \times 0.091954) + (0.538012 \times 0.454023) + (-0.461988 \times -0.545977)$
    $$\text{Sum} = -0.006991 + 0.244270 + 0.252235 = 0.489514$$
*   **Covariance:** $0.489514 / 3 = 0.163171$
*   **Correlation $r_{34}$:**
    $$r_{34} = \frac{0.163171}{0.411772 \times 0.413394} = \frac{0.163171}{0.170224} \approx \mathbf{0.958568}$$

By symmetry ($r_{jk} = r_{kj}$) and self-correlation ($r_{jj} = 1.0$), we obtain the complete symmetric correlation matrix $R_{\text{corr}}$:
$$R_{\text{corr}} = \begin{pmatrix}
1.000000 & -0.478364 & -0.519420 & -0.254476 \\
-0.478364 & 1.000000 & 0.998878 & 0.970984 \\
-0.519420 & 0.998878 & 1.000000 & 0.958568 \\
-0.254476 & 0.970984 & 0.958568 & 1.000000
\end{pmatrix}$$
*Note that quality, trust, and convenience are highly correlated ($r \approx 0.96 - 0.99$), indicating redundant signals, whereas cost represents an independent signal.*

---

### CRITIC Step 5: Calculate Information Measure ($C_j$)
The information measure combines standard deviation and conflict (non-redundancy):
$$C_j = \sigma'_j \times \sum_{k=1}^{n} (1 - r_{jk})$$

*   **Cost $C_1$:** 
    $$C_1 = 0.410656 \times ((1 - (-0.478364)) + (1 - (-0.519420)) + (1 - (-0.254476)))$$
    $$C_1 = 0.410656 \times (1.478364 + 1.519420 + 1.254476) = 0.410656 \times 4.252260 \approx \mathbf{1.746218}$$
*   **Quality $C_2$:** 
    $$C_2 = 0.409677 \times ((1 - (-0.478364)) + (1 - 0.998878) + (1 - 0.970984))$$
    $$C_2 = 0.409677 \times (1.478364 + 0.001122 + 0.029016) = 0.409677 \times 1.508502 \approx \mathbf{0.617999}$$
*   **Trust $C_3$:** 
    $$C_3 = 0.411772 \times ((1 - (-0.519420)) + (1 - 0.998878) + (1 - 0.958568))$$
    $$C_3 = 0.411772 \times (1.519420 + 0.001122 + 0.041432) = 0.411772 \times 1.561974 \approx \mathbf{0.643178}$$
*   **Convenience $C_4$:** 
    $$C_4 = 0.413394 \times ((1 - (-0.254476)) + (1 - 0.970984) + (1 - 0.958568))$$
    $$C_4 = 0.413394 \times (1.254476 + 0.029016 + 0.041432) = 0.413394 \times 1.324924 \approx \mathbf{0.547716}$$

Sum of $C$ values: $\sum C_j \approx \mathbf{3.555111}$

### CRITIC Step 6: Compute Normalized CRITIC Weights
We normalize $C$ values to sum to 1:
$$w_j = \frac{C_j}{\sum_{k=1}^n C_k}$$
*   **Weight Cost ($w_1$):** $1.746218 / 3.555111 \approx \mathbf{0.491185}$
*   **Weight Quality ($w_2$):** $0.617999 / 3.555111 \approx \mathbf{0.173834}$
*   **Weight Trust ($w_3$):** $0.643178 / 3.555111 \approx \mathbf{0.180916}$
*   **Weight Convenience ($w_4$):** $0.547716 / 3.555111 \approx \mathbf{0.154064}$

$$\mathbf{W_{\text{CRITIC}} = [0.491185,\ 0.173834,\ 0.180916,\ 0.154064]}$$

---

### TOPSIS with CRITIC Weights

We repeat the TOPSIS algorithm using $W_{\text{CRITIC}}$:

### TOPSIS Step 1 & 2: Normalize and Weight Matrix
Normalized matrix $R$ is identical to Path A. We multiply by $W_{\text{CRITIC}}$ to construct the weighted normalized matrix $V$:
$$v_{ij} = r_{ij} \times w_j$$

$$V = \begin{pmatrix}
0.203783 & 0.098082 & 0.092037 & 0.090629 \\
0.343001 & 0.115690 & 0.143993 & 0.115348 \\
0.286506 & 0.084935 & 0.059379 & 0.047081
\end{pmatrix}$$

### TOPSIS Step 3: Determine Ideal Solutions ($V^+, V^-$)
*   **Cost Column (Minimize):** 
    *   $v^+_{\text{Cost}} = \min(0.203783, 0.343001, 0.286506) = \mathbf{0.203783}$ (Laptop A)
    *   $v^-_{\text{Cost}} = \max(0.203783, 0.343001, 0.286506) = \mathbf{0.343001}$ (Laptop B)
*   **Quality Column (Maximize):** 
    *   $v^+_{\text{Quality}} = \max(0.098082, 0.115690, 0.084935) = \mathbf{0.115690}$ (Laptop B)
    *   $v^-_{\text{Quality}} = \min(0.098082, 0.115690, 0.084935) = \mathbf{0.084935}$ (Laptop C)
*   **Trust Column (Maximize):** 
    *   $v^+_{\text{Trust}} = \max(0.092037, 0.143993, 0.059379) = \mathbf{0.143993}$ (Laptop B)
    *   $v^-_{\text{Trust}} = \min(0.092037, 0.143993, 0.059379) = \mathbf{0.059379}$ (Laptop C)
*   **Convenience Column (Maximize):** 
    *   $v^+_{\text{Conv}} = \max(0.090629, 0.115348, 0.047081) = \mathbf{0.115348}$ (Laptop B)
    *   $v^-_{\text{Conv}} = \min(0.090629, 0.115348, 0.047081) = \mathbf{0.047081}$ (Laptop C)

$$V^+ = [0.203783, 0.115690, 0.143993, 0.115348]$$
$$V^- = [0.343001, 0.084935, 0.059379, 0.047081]$$

### TOPSIS Step 4: Calculate Distances ($S^+, S^-$)
$$S_i^+ = \sqrt{\sum_{j=1}^{n} (v_{ij} - v_j^+)^2}$$
$$S_i^- = \sqrt{\sum_{j=1}^{n} (v_{ij} - v_j^-)^2}$$

*   **Laptop A:**
    *   $S^+_A = \sqrt{(0.203783 - 0.203783)^2 + (0.098082 - 0.115690)^2 + (0.092037 - 0.143993)^2 + (0.090629 - 0.115348)^2}$
        $$S^+_A = \sqrt{0.0^2 + (-0.017608)^2 + (-0.051956)^2 + (-0.024719)^2}$$
        $$S^+_A = \sqrt{0.0 + 0.000310 + 0.002699 + 0.000611} = \sqrt{0.003620} \approx \mathbf{0.060170}$$
    *   $S^-_A = \sqrt{(0.203783 - 0.343001)^2 + (0.098082 - 0.084935)^2 + (0.092037 - 0.059379)^2 + (0.090629 - 0.047081)^2}$
        $$S^-_A = \sqrt{(-0.139218)^2 + 0.013147^2 + 0.032658^2 + 0.043548^2}$$
        $$S^-_A = \sqrt{0.019382 + 0.000173 + 0.001067 + 0.001896} = \sqrt{0.022518} \approx \mathbf{0.150059}$$
*   **Laptop B:**
    *   $S^+_B = \sqrt{(0.343001 - 0.203783)^2 + (0.115690 - 0.115690)^2 + (0.143993 - 0.143993)^2 + (0.115348 - 0.115348)^2}$
        $$S^+_B = \sqrt{0.139218^2 + 0.0^2 + 0.0^2 + 0.0^2}$$
        $$S^+_B = \sqrt{0.019382} \approx \mathbf{0.139218}$$
    *   $S^-_B = \sqrt{(0.343001 - 0.343001)^2 + (0.115690 - 0.084935)^2 + (0.143993 - 0.059379)^2 + (0.115348 - 0.047081)^2}$
        $$S^-_B = \sqrt{0.0^2 + 0.030755^2 + 0.084614^2 + 0.068267^2}$$
        $$S^-_B = \sqrt{0.0 + 0.000946 + 0.007160 + 0.004660} = \sqrt{0.012766} \approx \mathbf{0.112987}$$
*   **Laptop C:**
    *   $S^+_C = \sqrt{(0.286506 - 0.203783)^2 + (0.084935 - 0.115690)^2 + (0.059379 - 0.143993)^2 + (0.047081 - 0.115348)^2}$
        $$S^+_C = \sqrt{0.082723^2 + (-0.030755)^2 + (-0.084614)^2 + (-0.068267)^2}$$
        $$S^+_C = \sqrt{0.006843 + 0.000946 + 0.007160 + 0.004660} = \sqrt{0.019609} \approx \mathbf{0.140033}$$
    *   $S^-_C = \sqrt{(0.286506 - 0.343001)^2 + (0.084935 - 0.084935)^2 + (0.059379 - 0.059379)^2 + (0.047081 - 0.047081)^2}$
        $$S^-_C = \sqrt{(-0.056495)^2 + 0.0^2 + 0.0^2 + 0.0^2}$$
        $$S^-_C = \sqrt{0.003192} \approx \mathbf{0.056494}$$

### TOPSIS Step 5: Calculate Closeness Coefficient ($P_i$)
*   **Laptop A (Budget Master):** $P_A = 0.150059 / (0.060170 + 0.150059) \approx \mathbf{0.713787}$
*   **Laptop B (Pro Performer):** $P_B = 0.112987 / (0.139218 + 0.112987) \approx \mathbf;{\mathbf{0.447996}}$
*   **Laptop C (Value Renewed):** $P_C = 0.056494 / (0.140033 + 0.056494) \approx \mathbf{0.287463}$

### CRITIC Weights Final Ranks
$$\mathbf{Laptop\ A\ (0.713787) > Laptop\ B\ (0.447996) > Laptop\ C\ (0.287463)}$$

---

## 7. Comparative Analysis & Summary

The final rankings calculated under the two paths are:

| Product | Manual Weights Rank (Default) | CRITIC Weights Rank (Automatic) |
| :--- | :--- | :--- |
| **Laptop A (Budget Master)** | **1st** (Score: $0.6501$) | **1st** (Score: $0.7138$) |
| **Laptop B (Pro Performer)** | **2nd** (Score: $0.5064$) | **2nd** (Score: $0.4480$) |
| **Laptop C (Value Renewed)** | **3rd** (Score: $0.2550$) | **3rd** (Score: $0.2875$) |

---

## 8. Model Validation & Sensitivity Analysis

To analyze the performance of these outcomes, we apply two mathematical concepts: **Pareto Dominance** and **Rational Trade-Off Analysis**.

### 8.1 Pareto Dominance Analysis
In multi-objective optimization, alternative $X$ **Pareto-dominates** alternative $Y$ if:
1. $X$ is no worse than $Y$ across all criteria.
2. $X$ is strictly better than $Y$ in at least one criterion.

Let's compare **Laptop A** and **Laptop C**:
*   $\text{totalCost}$: Laptop A ($50,500$) is cheaper than Laptop C ($71,000$) $\rightarrow$ **A is better**.
*   $\text{qualityIndex}$: Laptop A ($0.725162$) is higher quality than Laptop C ($0.627958$) $\rightarrow$ **A is better**.
*   $\text{trust}$: Laptop A ($0.620000$) is more trustworthy than Laptop C ($0.400000$) $\rightarrow$ **A is better**.
*   $\text{convenience}$: Laptop A ($0.550000$) is more convenient than Laptop C ($0.285714$) $\rightarrow$ **A is better**.

Because Laptop A is superior to Laptop C in **every single criterion**, Laptop A Pareto-dominates Laptop C. It is mathematically impossible for any weighting system to rank Laptop C above Laptop A. Both our manual and CRITIC routes respect this dominance, ranking Laptop A 1st and Laptop C behind it.

### 8.2 Rational Trade-Off Analysis (Laptop A vs. Laptop B)
Comparing Laptop A (Budget Master) to Laptop B (Pro Performer) demonstrates TOPSIS's ability to balance trade-offs.

If the user wants to upgrade from Laptop A to Laptop B:
*   They must pay a **$68.3\%$ price premium** ($50,500 \rightarrow 85,000$ PKR).
*   In return, they get:
    *   A **$17.9\%$ improvement** in quality index ($0.725 \rightarrow 0.855$).
    *   A **$56.4\%$ improvement** in trust ($0.620 \rightarrow 0.970$).
    *   A **$27.2\%$ improvement** in convenience ($0.550 \rightarrow 0.700$).

For a balanced consumer profile (reflected in our Default Weights), paying a $68.3\%$ premium to gain $18\%$ to $56\%$ across other criteria is a poor trade-off. Laptop A represents a more balanced choice, which is why TOPSIS ranks it 1st ($0.650$) and Laptop B 2nd ($0.506$).

If a user values quality above all else (e.g., custom weights set to $[0.1, 0.6, 0.2, 0.1]$), the trade-off calculation shifts, and Laptop B correctly moves to 1st place. This demonstrates the model's adaptability.

### 8.3 Scale Normalization in CRITIC
Under the scaled CRITIC path, Laptop B ranks 2nd, while Laptop C remains 3rd.
*   By performing Min-Max scaling on raw columns before CRITIC analysis, we mapped the criteria to a shared unit-free scale ($[0,1]$).
*   This allowed standard deviation to reflect actual variance of scores, rather than absolute size of numbers.
*   CRITIC successfully identified the high correlation (redundancy) among quality, trust, and convenience, and adjusted their weights, while recognizing cost as an independent signal.
*   This demonstrates that our engine handles scale normalization correctly, avoiding cost unit dominance and delivering stable, mathematically sound rankings.
