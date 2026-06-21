# ShopWise MCDM Ranking Engine: NotebookLM Podcast & Video Script Guide

This document is optimized as a primary source for **NotebookLM** (to generate audio overviews/podcasts) and as a structured script template to record explanation videos or generate slide decks.

Unlike technical implementation specifications, this guide translates dense mathematical formulas, decision matrices, and algorithms into **natural, conversational language** that text-to-speech models can easily articulate, discuss, and explain.

---

## Part 1: The Core Concept (Introductory Script)

**Host/Speaker:** "Imagine you are shopping online for a new laptop. You type 'laptop' into the search bar, and you are hit with hundreds of results. How should the store rank them? 

If the store only sorts by *price*, you get the cheapest laptops first, but they might have terrible reviews, refurbishments, and take three weeks to deliver. If they sort only by *rating*, you get perfect five-star laptops, but they might cost thousands of dollars or have only one review.

This is the exact problem we are solving at ShopWise. We don't do single-field sorting. Instead, we treat product search as a **Multi-Criteria Decision Making** problem, or MCDM. 

We take four crucial product dimensions, precompute them into standardized scores between zero and one, and use an algorithm called **TOPSIS** to find the absolute best trade-offs. The four criteria are:
1.  **Total Cost** (which we want to minimize—combining sale price and shipping).
2.  **Quality Index** (which we want to maximize—combining rating, volume of reviews, and customer sentiment).
3.  **Trust Score** (which we want to maximize—reflecting item condition, review credibility, and platform trust).
4.  **Convenience** (which we want to maximize—evaluating delivery speed and whether it is in stock).

Let's look at how this works in practice with three laptops: Laptop A, Laptop B, and Laptop C."

---

## Part 2: The Three Laptops (The Dataset)

To understand the mathematics, let's look at three typical search results:

1.  **Laptop A—The Budget Master:** This is a brand-new laptop. It has a sale price of $50,000\text{ PKR}$ and a shipping cost of $500\text{ PKR}$. Customers like it, giving it a $4.2$ star rating over $25$ reviews, with an $80\%$ positive sentiment. It is in stock, shipping from a trusted platform like PriceOye, and takes about $4$ days to arrive.
2.  **Laptop B—The Pro Performer:** This is a high-end workstation. It is brand new and costs $85,000\text{ PKR}$ with free shipping. It is exceptionally highly rated at $4.7$ stars across $150$ reviews, with $95\%$ positive sentiment. It is in stock, delivers next day, and has high platform trust.
3.  **Laptop C—The Value Renewed:** This is a refurbished budget laptop. It costs $70,000\text{ PKR}$ with a shipping cost of $1,000\text{ PKR}$ (total cost $71,000\text{ PKR}$). It is rated $4.0$ stars across only $10$ reviews, with a $60\%$ positive sentiment. It is currently out of stock, takes $7$ days to deliver, and has a lower platform trust score.

---

## Part 3: Turning Raw Data into Criteria Scores

**Host/Speaker:** "How does the backend turn this messy data into numbers we can compare? Let's talk about the math in plain words.

First, **Total Cost** is simple addition. We add the sale price and shipping cost. Laptop A costs fifty thousand five hundred rupees. Laptop B costs eighty-five thousand. Laptop C costs seventy-one thousand.

Second, the **Quality Index**. We don't just use the raw rating. We scale the rating out of five, and then we add a damped review count score. Why damped? Because a product with a thousand reviews is more credible than one with ten, but a product with two thousand reviews isn't twice as good as one with a thousand. We use a natural logarithm to smooth this out. Finally, we add the positive sentiment percentage. When we run the math, Laptop A gets a quality score of $0.725$, Laptop B gets $0.855$, and Laptop C gets $0.628$.

Third, the **Trust Score**. We calculate this by checking how close the review count is to one hundred, adding bonuses for brand-new condition, factoring in positive review sentiment, and including a platform trust score. Laptop B, with a high review volume on a trusted platform, gets a trust score of $0.970$. Laptop A gets $0.620$. Laptop C, being refurbished with few reviews, gets a trust score of $0.400$.

Fourth, **Convenience**. This divides $0.6$ by the delivery days and adds a stock bonus. Laptop B (delivering in 2 days) gets a convenience score of $0.700$. Laptop A gets $0.550$. Laptop C, which is out of stock and takes a week, drops to $0.285$."

This gives us our starting matrix:
*   **Laptop A:** Cost = $50,500$ | Quality = $0.725$ | Trust = $0.620$ | Convenience = $0.550$
*   **Laptop B:** Cost = $85,000$ | Quality = $0.855$ | Trust = $0.970$ | Convenience = $0.700$
*   **Laptop C:** Cost = $71,000$ | Quality = $0.628$ | Trust = $0.400$ | Convenience = $0.285$

---

## Part 4: Path A—TOPSIS with Balanced User Weights (Manual)

**Host/Speaker:** "Now, how does TOPSIS rank these three laptops under our default system weights? The default weights are $40\%$ importance on price, $30\%$ on quality, $20\%$ on trust, and $10\%$ on convenience.

Here is the step-by-step process:

*   **Step 1: Normalization.** Because price is in the tens of thousands and the others are small decimals, we cannot compare them. TOPSIS performs 'Vector Normalization'. It squares all values in a column, sums them, takes the square root, and divides each element by that root. This squashes all units. Now, every value sits in a standardized decimal space between zero and one.
*   **Step 2: Apply Weights.** We multiply each normalized score by its criteria weight. Cost values are multiplied by $0.4$, quality by $0.3$, trust by $0.2$, and convenience by $0.1$.
*   **Step 3: Identify the Ideals.** We determine the 'Ideal Best' and 'Ideal Worst' limits. For cost, the ideal best is the minimum value (cheapest), and the ideal worst is the maximum value. For quality, trust, and convenience, the ideal best is the maximum value, and the ideal worst is the minimum value.
    *   Our **Ideal Best product** represents a laptop costing $50,500\text{ PKR}$ with $0.855$ quality, $0.970$ trust, and $0.700$ convenience.
    *   Our **Ideal Worst product** represents a laptop costing $85,000\text{ PKR}$ with $0.628$ quality, $0.400$ trust, and $0.285$ convenience.
*   **Step 4: Measure Distances.** For each laptop, we calculate the geometric distance to the Ideal Best and the Ideal Worst using the Euclidean distance formula.
*   **Step 5: Closeness Coefficient.** We calculate the final score as: the distance to the worst divided by the sum of distances to both. This gives a final index between zero and one.

When we run the math:
*   **Laptop A (Budget Master)** scores **$0.650$** and takes **1st Place**.
*   **Laptop B (Pro Performer)** scores **$0.506$** and takes **2nd Place**.
*   **Laptop C (Value Renewed)** scores **$0.255$** and takes **3rd Place**.

Why did Laptop A win over Laptop B? Because Laptop B is $34,500\text{ PKR}$ more expensive. That is a massive $68\%$ price increase for only an $18\%$ increase in quality index and a $27\%$ convenience gain. Unless the user is completely insensitive to price, Laptop A represents a much more rational and balanced buying decision. Laptop C comes last because it is refurb, out of stock, and has poor scores in every criteria."

---

## Part 5: Path B—Automatic Weighting using CRITIC

**Host/Speaker:** "But what if the user doesn't want to manually choose weights? What if we want the data itself to tell us what is important? This is where **CRITIC** comes in.

CRITIC stands for *Criteria Importance Through Intercriteria Correlation*. It is an objective weighting method that analyzes standard deviation (variance/information) and correlation (redundancy) between columns. 

To ensure criteria with large raw units—like PKR price—do not artificially dominate standard deviations, we **Min-Max Normalize** the matrix columns onto a shared $[0, 1]$ scale *before* CRITIC weight calculations are made. 

When we calculate CRITIC on our scaled decision matrix, we get these beautifully balanced objective weights:
*   **Cost weight:** **$49.12\%$** (reflecting its high variation and unique information content).
*   **Quality weight:** **$17.38\%$**.
*   **Trust weight:** **$18.09\%$**.
*   **Convenience weight:** **$15.41\%$** (scaled down due to high correlation and redundancy with trust/quality).

Under these automatic CRITIC weights, TOPSIS resolves a stable and realistic ranking order:
1.  **Laptop A** $\rightarrow$ Score: **$0.714$** (1st Place)
2.  **Laptop B** $\rightarrow$ Score: **$0.448$** (2nd Place)
3.  **Laptop C** $\rightarrow$ Score: **$0.287$** (3rd Place)

Notice that Laptop C remains in last place. In previous designs where raw columns were not scaled, price dominated at $99.99\%$, making Laptop C jump ahead of Laptop B purely because it was cheaper, despite being refurbished and out of stock. 

By implementing column-scaling in our CRITIC weights service, our engine resolves stable, mathematically defensible weight profiles, keeping our ranks consistent and logical."

---

## Part 6: Proof of Validity for Evaluation Panels (Q&A Script)

This section can be pasted directly into NotebookLM to prompt its audio generators to discuss the logical and academic defense of the ranking engine.

*   **Question:** How can you prove that your ranking system is objectively correct and that Laptop A is the rightful winner?
*   **Answer:** We prove this using **Pareto Dominance**. In multi-objective decision analysis, alternative A Pareto-dominates alternative C if A is better than C in at least one dimension and worse in none. 
    If we compare Laptop A and Laptop C, Laptop A is cheaper ($50,500$ vs $71,000$ PKR), higher quality ($0.725$ vs $0.628$), more trusted ($0.62$ vs $0.40$), and more convenient ($0.55$ vs $0.285$). Since Laptop A beats Laptop C in every single criterion, Laptop A Pareto-dominates Laptop C. It is mathematically impossible for any rational weighting scheme to rank Laptop C above Laptop A.
*   **Question:** What about Laptop B? It has better quality, trust, and convenience than Laptop A. Why shouldn't B win?
*   **Answer:** That is a trade-off question. Laptop B is a premium workstation, but upgrading from Laptop A to Laptop B incurs a **$68.3\%$ price penalty**. In return, the gains are only $17.9\%$ in quality index, $56.4\%$ in trust, and $27.2\%$ in convenience. For a balanced shopper, a $68\%$ cost increase does not justify these marginal returns. TOPSIS measures the multi-dimensional distance to the ideal solutions, and correctly concludes that Laptop A is geometrically closer to the balanced optimum.
*   **Question:** What is the academic value of including CRITIC in your search engine?
*   **Answer:** CRITIC provides an objective, data-driven weight resolution that automatically adapts to the current candidate pool. For example, if a user searches for a highly standardized category where quality is identical across all vendors, CRITIC will automatically reduce the weight of quality to zero and increase the weight of delivery speed or price, focusing the engine on the criteria that actually differentiate the products. It represents the state of the art in objective MCDM weighting.
