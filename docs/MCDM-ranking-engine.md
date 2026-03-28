# ShopWise Backend — MCDM Ranking Engine (Full Implementation Spec)

---

# 1. 🎯 Goal of This Module

Build a **high-performance ranking engine** that:

<pre class="overflow-visible! px-0!" data-start="473" data-end="598"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute end-1.5 top-1 z-2 md:end-2 md:top-1"></div><div class="w-full overflow-x-hidden overflow-y-auto pe-11 pt-3"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span>Search → Limit (≤200) → Criteria → Weights (Default/User/CRITIC) → Normalize → TOPSIS → Score → Explain → Respond</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

Key requirements:

* Fast (≤200 products per request)
* Deterministic & explainable
* Supports **default weights + user sliders + CRITIC**
* Uses **precomputed criteria** for speed

---

# 2. 🗄️ Data Storage Strategy (IMPORTANT DECISION)

## 2.1 Where to store computed criteria?

### ✅ Final Decision: **Store inside `products` collection**

<pre class="overflow-visible! px-0!" data-start="944" data-end="1082"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute inset-x-4 top-12 bottom-4"><div class="pointer-events-none sticky z-40 shrink-0 z-1!"><div class="sticky bg-token-border-light"></div></div></div><div class="w-full overflow-x-hidden overflow-y-auto"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span class="ͼv">computed_scores</span><span>: {</span><br/><span></span><span class="ͼv">totalCost</span><span>: </span><span class="ͼt">Number</span><span>,</span><br/><span></span><span class="ͼt">qualityIndex</span><span>: </span><span class="ͼt">Number</span><span>,</span><br/><span></span><span class="ͼt">trust</span><span>: </span><span class="ͼt">Number</span><span>,</span><br/><span></span><span class="ͼt">convenience</span><span>: </span><span class="ͼt">Number</span><span>,</span><br/><span></span><span class="ͼt">lastComputedAt</span><span>: </span><span class="ͼt">Date</span><br/><span>}</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

### ✅ Why NOT separate collection?

* Extra joins → slower
* You already fetch products → keep everything in one document
* Ranking must be **fast (read-optimized)**

---

## 2.2 Indexing

Add:

<pre class="overflow-visible! px-0!" data-start="1279" data-end="1362"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute inset-x-4 top-12 bottom-4"><div class="pointer-events-none sticky z-40 shrink-0 z-1!"><div class="sticky bg-token-border-light"></div></div></div><div class="w-full overflow-x-hidden overflow-y-auto"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span>{ </span><span class="ͼr">"computed_scores.qualityIndex"</span><span>: </span><span class="ͼn">-</span><span class="ͼq">1</span><span> }</span><br/><span>{ </span><span class="ͼr">"computed_scores.totalCost"</span><span>: </span><span class="ͼq">1</span><span> }</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

# 3. 🔁 Precomputation System

---

## 3.1 Script: Compute Criteria

### File:

<pre class="overflow-visible! px-0!" data-start="1448" data-end="1491"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute end-1.5 top-1 z-2 md:end-2 md:top-1"></div><div class="w-full overflow-x-hidden overflow-y-auto pe-11 pt-3"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span>scripts/computeProductScores.js</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

## Responsibilities:

* Process products in batches
* Compute all 4 criteria
* Update `computed_scores`

---

## Pseudo Implementation:

<pre class="overflow-visible! px-0!" data-start="1635" data-end="2122"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute inset-x-4 top-12 bottom-4"><div class="pointer-events-none sticky z-40 shrink-0 z-1!"><div class="sticky bg-token-border-light"></div></div></div><div class="w-full overflow-x-hidden overflow-y-auto"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span class="ͼn">for</span><span> (</span><span class="ͼn">const</span><span></span><span class="ͼt">product</span><span></span><span class="ͼn">of</span><span></span><span class="ͼt">products</span><span>) {</span><br/><span></span><span class="ͼn">const</span><span></span><span class="ͼt">totalCost</span><span></span><span class="ͼn">=</span><span></span><span class="ͼt">computeTotalCost</span><span>(</span><span class="ͼt">product</span><span>);</span><br/><span></span><span class="ͼn">const</span><span></span><span class="ͼt">qualityIndex</span><span></span><span class="ͼn">=</span><span></span><span class="ͼt">computeQualityIndex</span><span>(</span><span class="ͼt">product</span><span>);</span><br/><span></span><span class="ͼn">const</span><span></span><span class="ͼt">trust</span><span></span><span class="ͼn">=</span><span></span><span class="ͼt">computeTrust</span><span>(</span><span class="ͼt">product</span><span>);</span><br/><span></span><span class="ͼn">const</span><span></span><span class="ͼt">convenience</span><span></span><span class="ͼn">=</span><span></span><span class="ͼt">computeConvenience</span><span>(</span><span class="ͼt">product</span><span>);</span><br/><br/><span></span><span class="ͼn">await</span><span></span><span class="ͼt">Product</span><span class="ͼn">.</span><span>updateOne(</span><br/><span>    { _id: </span><span class="ͼt">product</span><span class="ͼn">.</span><span>_id },</span><br/><span>    {</span><br/><span>      $set: {</span><br/><span>        computed_scores: {</span><br/><span>          totalCost,</span><br/><span>          qualityIndex,</span><br/><span>          trust,</span><br/><span>          convenience,</span><br/><span>          lastComputedAt: </span><span class="ͼn">new</span><span></span><span class="ͼt">Date</span><span>()</span><br/><span>        }</span><br/><span>      }</span><br/><span>    }</span><br/><span>  );</span><br/><span>}</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

## 3.2 Optimization

* Batch size: 200–500
* Parallel processing (Promise.all with limit)
* Skip already computed (if updated recently)

---

## 3.3 GitHub Actions Workflow (Daily)

### File:

<pre class="overflow-visible! px-0!" data-start="2321" data-end="2369"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute end-1.5 top-1 z-2 md:end-2 md:top-1"></div><div class="w-full overflow-x-hidden overflow-y-auto pe-11 pt-3"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span>.github/workflows/compute-scores.yml</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

### Config:

<pre class="overflow-visible! px-0!" data-start="2389" data-end="2747"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute inset-x-4 top-12 bottom-4"><div class="pointer-events-none sticky z-40 shrink-0 z-1!"><div class="sticky bg-token-border-light"></div></div></div><div class="w-full overflow-x-hidden overflow-y-auto"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span>name: Compute Product Scores</span><br/><br/><span>on:</span><br/><span>  schedule:</span><br/><span>    - cron: </span><span class="ͼr">'0 2 * * *'</span><span></span><span class="ͼl"># Daily at 2 AM</span><br/><span>  workflow_dispatch:</span><br/><br/><span>jobs:</span><br/><span>  compute:</span><br/><span>    runs-on: ubuntu-latest</span><br/><br/><span>    steps:</span><br/><span>      - uses: actions/checkout@v3</span><br/><br/><span>      - name: Install dependencies</span><br/><span>        run: npm install</span><br/><br/><span>      - name: Run score computation</span><br/><span>        run: node scripts/computeProductScores.js</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

## 3.4 Smart Update Logic

Only recompute if:

<pre class="overflow-visible! px-0!" data-start="2801" data-end="2851"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute inset-x-4 top-12 bottom-4"><div class="pointer-events-none sticky z-40 shrink-0 z-1!"><div class="sticky bg-token-border-light"></div></div></div><div class="w-full overflow-x-hidden overflow-y-auto"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span class="ͼn">if</span><span> (</span><span class="ͼt">product</span><span class="ͼn">.</span><span>updated_at </span><span class="ͼn">></span><span></span><span class="ͼt">lastComputedAt</span><span>)</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

# 4. 🔍 Search + Limit Strategy

---

## RULE:

<pre class="overflow-visible! px-0!" data-start="2906" data-end="2965"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute end-1.5 top-1 z-2 md:end-2 md:top-1"></div><div class="w-full overflow-x-hidden overflow-y-auto pe-11 pt-3"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span>ALWAYS LIMIT TO MAX 200 PRODUCTS BEFORE RANKING</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

## Flow:

<pre class="overflow-visible! px-0!" data-start="2982" data-end="3078"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute end-1.5 top-1 z-2 md:end-2 md:top-1"></div><div class="w-full overflow-x-hidden overflow-y-auto pe-11 pt-3"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span>User Search</span><br/><span>   ↓</span><br/><span>DB Query (filters + text search)</span><br/><span>   ↓</span><br/><span>LIMIT 200</span><br/><span>   ↓</span><br/><span>Ranking Engine</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

## Repository Implementation:

<pre class="overflow-visible! px-0!" data-start="3116" data-end="3170"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute inset-x-4 top-12 bottom-4"><div class="pointer-events-none sticky z-40 shrink-0 z-1!"><div class="sticky bg-token-border-light"></div></div></div><div class="w-full overflow-x-hidden overflow-y-auto"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span class="ͼt">limit</span><span></span><span class="ͼn">=</span><span></span><span class="ͼt">Math</span><span class="ͼn">.</span><span>min(</span><span class="ͼt">request</span><span class="ͼn">.</span><span>limit </span><span class="ͼn">||</span><span></span><span class="ͼq">150</span><span>, </span><span class="ͼq">200</span><span>);</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

# 5. ⚙️ Criteria Definitions (Final)

---

## 5.1 Total Cost (Minimize)

<pre class="overflow-visible! px-0!" data-start="3250" data-end="3316"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute inset-x-4 top-12 bottom-4"><div class="pointer-events-none sticky z-40 shrink-0 z-1!"><div class="sticky bg-token-border-light"></div></div></div><div class="w-full overflow-x-hidden overflow-y-auto"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span class="ͼt">totalCost</span><span></span><span class="ͼn">=</span><span> (</span><span class="ͼt">sale_price</span><span></span><span class="ͼn">||</span><span></span><span class="ͼt">price</span><span>) </span><span class="ͼn">+</span><span> (</span><span class="ͼt">shipping_cost</span><span></span><span class="ͼn">||</span><span></span><span class="ͼq">0</span><span>)</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

## 5.2 Quality Index (Maximize)

<pre class="overflow-visible! px-0!" data-start="3356" data-end="3488"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute inset-x-4 top-12 bottom-4"><div class="pointer-events-none sticky z-40 shrink-0 z-1!"><div class="sticky bg-token-border-light"></div></div></div><div class="w-full overflow-x-hidden overflow-y-auto"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span class="ͼt">qualityIndex</span><span></span><span class="ͼn">=</span><br/><span>  (</span><span class="ͼt">average_rating</span><span></span><span class="ͼn">/</span><span></span><span class="ͼq">5</span><span>) </span><span class="ͼn">*</span><span></span><span class="ͼq">0.5</span><span></span><span class="ͼn">+</span><br/><span>  (</span><span class="ͼt">Math</span><span class="ͼn">.</span><span>log(</span><span class="ͼt">review_count</span><span></span><span class="ͼn">+</span><span></span><span class="ͼq">1</span><span>) </span><span class="ͼn">/</span><span></span><span class="ͼq">10</span><span>) </span><span class="ͼn">*</span><span></span><span class="ͼq">0.2</span><span></span><span class="ͼn">+</span><br/><span>  (</span><span class="ͼt">positive_percent</span><span></span><span class="ͼn">/</span><span></span><span class="ͼq">100</span><span>) </span><span class="ͼn">*</span><span></span><span class="ͼq">0.3</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

## 5.3 Trust (Maximize)

<pre class="overflow-visible! px-0!" data-start="3520" data-end="3683"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute inset-x-4 top-12 bottom-4"><div class="pointer-events-none sticky z-40 shrink-0 z-1!"><div class="sticky bg-token-border-light"></div></div></div><div class="w-full overflow-x-hidden overflow-y-auto"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span class="ͼt">trust</span><span></span><span class="ͼn">=</span><br/><span></span><span class="ͼt">Math</span><span class="ͼn">.</span><span>min(</span><span class="ͼt">review_count</span><span></span><span class="ͼn">/</span><span></span><span class="ͼq">100</span><span>, </span><span class="ͼq">1</span><span>) </span><span class="ͼn">*</span><span></span><span class="ͼq">0.4</span><span></span><span class="ͼn">+</span><br/><span>  (</span><span class="ͼt">condition</span><span></span><span class="ͼn">===</span><span></span><span class="ͼr">"new"</span><span></span><span class="ͼn">?</span><span></span><span class="ͼq">1</span><span></span><span class="ͼn">:</span><span></span><span class="ͼq">0.6</span><span>) </span><span class="ͼn">*</span><span></span><span class="ͼq">0.2</span><span></span><span class="ͼn">+</span><br/><span>  (</span><span class="ͼt">positive_percent</span><span></span><span class="ͼn">/</span><span></span><span class="ͼq">100</span><span>) </span><span class="ͼn">*</span><span></span><span class="ͼq">0.2</span><span></span><span class="ͼn">+</span><br/><span></span><span class="ͼt">platformTrustScore</span><span></span><span class="ͼn">*</span><span></span><span class="ͼq">0.2</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

## 5.4 Convenience (Maximize)

<pre class="overflow-visible! px-0!" data-start="3721" data-end="3821"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute inset-x-4 top-12 bottom-4"><div class="pointer-events-none sticky z-40 shrink-0 z-1!"><div class="sticky bg-token-border-light"></div></div></div><div class="w-full overflow-x-hidden overflow-y-auto"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span class="ͼt">convenience</span><span></span><span class="ͼn">=</span><br/><span>  (</span><span class="ͼq">1</span><span></span><span class="ͼn">/</span><span></span><span class="ͼt">deliveryDays</span><span>) </span><span class="ͼn">*</span><span></span><span class="ͼq">0.6</span><span></span><span class="ͼn">+</span><br/><span>  (</span><span class="ͼt">availability</span><span></span><span class="ͼn">===</span><span></span><span class="ͼr">"in stock"</span><span></span><span class="ͼn">?</span><span></span><span class="ͼq">1</span><span></span><span class="ͼn">:</span><span></span><span class="ͼq">0.5</span><span>) </span><span class="ͼn">*</span><span></span><span class="ͼq">0.4</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

# 6. ⚖️ Weight System

---

## 6.1 Default Weights (MANDATORY)

<pre class="overflow-visible! px-0!" data-start="3892" data-end="3977"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute inset-x-4 top-12 bottom-4"><div class="pointer-events-none sticky z-40 shrink-0 z-1!"><div class="sticky bg-token-border-light"></div></div></div><div class="w-full overflow-x-hidden overflow-y-auto"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span>{</span><br/><span></span><span class="ͼv">totalCost</span><span>: </span><span class="ͼq">0.4</span><span>,</span><br/><span></span><span class="ͼt">qualityIndex</span><span>: </span><span class="ͼq">0.3</span><span>,</span><br/><span></span><span class="ͼt">trust</span><span>: </span><span class="ͼq">0.2</span><span>,</span><br/><span></span><span class="ͼt">convenience</span><span>: </span><span class="ͼq">0.1</span><br/><span>}</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

## 6.2 User Custom Weights (Frontend Sliders)

### Input:

<pre class="overflow-visible! px-0!" data-start="4043" data-end="4165"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute inset-x-4 top-12 bottom-4"><div class="pointer-events-none sticky z-40 shrink-0 z-1!"><div class="sticky bg-token-border-light"></div></div></div><div class="w-full overflow-x-hidden overflow-y-auto"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span>{</span><br/><span>  "weights": {</span><br/><span>    "totalCost": </span><span class="ͼq">0.5</span><span>,</span><br/><span>    "qualityIndex": </span><span class="ͼq">0.2</span><span>,</span><br/><span>    "trust": </span><span class="ͼq">0.2</span><span>,</span><br/><span>    "convenience": </span><span class="ͼq">0.1</span><br/><span>  }</span><br/><span>}</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

## Normalize:

<pre class="overflow-visible! px-0!" data-start="4187" data-end="4281"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute inset-x-4 top-12 bottom-4"><div class="pointer-events-none sticky z-40 shrink-0 z-1!"><div class="sticky bg-token-border-light"></div></div></div><div class="w-full overflow-x-hidden overflow-y-auto"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span class="ͼt">sum</span><span></span><span class="ͼn">=</span><span></span><span class="ͼt">totalCost</span><span></span><span class="ͼn">+</span><span></span><span class="ͼt">qualityIndex</span><span></span><span class="ͼn">+</span><span></span><span class="ͼt">trust</span><span></span><span class="ͼn">+</span><span></span><span class="ͼt">convenience</span><br/><br/><span class="ͼt">normalizedWeight</span><span></span><span class="ͼn">=</span><span></span><span class="ͼt">value</span><span></span><span class="ͼn">/</span><span></span><span class="ͼt">sum</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

# 7. 🧠 CRITIC Weight Calculation (Objective)

---

## File:

<pre class="overflow-visible! px-0!" data-start="4349" data-end="4392"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute end-1.5 top-1 z-2 md:end-2 md:top-1"></div><div class="w-full overflow-x-hidden overflow-y-auto pe-11 pt-3"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span>src/services/weights.service.js</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

## Steps:

### 1. Build matrix

<pre class="overflow-visible! px-0!" data-start="4431" data-end="4498"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute inset-x-4 top-12 bottom-4"><div class="pointer-events-none sticky z-40 shrink-0 z-1!"><div class="sticky bg-token-border-light"></div></div></div><div class="w-full overflow-x-hidden overflow-y-auto"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span class="ͼt">matrix</span><span></span><span class="ͼn">=</span><span> [</span><br/><span>  [</span><span class="ͼt">cost</span><span>, </span><span class="ͼt">quality</span><span>, </span><span class="ͼt">trust</span><span>, </span><span class="ͼt">convenience</span><span>],</span><br/><span>  ...</span><br/><span>]</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

### 2. Standard Deviation

<pre class="overflow-visible! px-0!" data-start="4532" data-end="4573"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute inset-x-4 top-12 bottom-4"><div class="pointer-events-none sticky z-40 shrink-0 z-1!"><div class="sticky bg-token-border-light"></div></div></div><div class="w-full overflow-x-hidden overflow-y-auto"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span class="ͼt">σ_j</span><span></span><span class="ͼn">=</span><span></span><span class="ͼt">std deviation of column j</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

### 3. Correlation Matrix

<pre class="overflow-visible! px-0!" data-start="4607" data-end="4660"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute inset-x-4 top-12 bottom-4"><div class="pointer-events-none sticky z-40 shrink-0 z-1!"><div class="sticky bg-token-border-light"></div></div></div><div class="w-full overflow-x-hidden overflow-y-auto"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span class="ͼt">r_jk</span><span></span><span class="ͼn">=</span><span></span><span class="ͼt">correlation between criteria j and k</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

### 4. Information Measure

<pre class="overflow-visible! px-0!" data-start="4695" data-end="4728"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute inset-x-4 top-12 bottom-4"><div class="pointer-events-none sticky z-40 shrink-0 z-1!"><div class="sticky bg-token-border-light"></div></div></div><div class="w-full overflow-x-hidden overflow-y-auto"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span class="ͼt">C_j</span><span></span><span class="ͼn">=</span><span></span><span class="ͼt">σ_j</span><span></span><span class="ͼn">*</span><span></span><span class="ͼt">Σ</span><span>(</span><span class="ͼq">1</span><span></span><span class="ͼn">-</span><span></span><span class="ͼt">r_jk</span><span>)</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

### 5. Normalize Weights

<pre class="overflow-visible! px-0!" data-start="4761" data-end="4789"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute inset-x-4 top-12 bottom-4"><div class="pointer-events-none sticky z-40 shrink-0 z-1!"><div class="sticky bg-token-border-light"></div></div></div><div class="w-full overflow-x-hidden overflow-y-auto"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span class="ͼt">w_j</span><span></span><span class="ͼn">=</span><span></span><span class="ͼt">C_j</span><span></span><span class="ͼn">/</span><span></span><span class="ͼt">Σ</span><span>(</span><span class="ͼt">C_j</span><span>)</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

# 8. 🏆 TOPSIS Ranking Implementation

---

## File:

<pre class="overflow-visible! px-0!" data-start="4849" data-end="4880"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute end-1.5 top-1 z-2 md:end-2 md:top-1"></div><div class="w-full overflow-x-hidden overflow-y-auto pe-11 pt-3"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span>src/utils/topsis.js</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

## Steps:

---

### Step 1: Normalize Matrix

<pre class="overflow-visible! px-0!" data-start="4933" data-end="4973"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute inset-x-4 top-12 bottom-4"><div class="pointer-events-none sticky z-40 shrink-0 z-1!"><div class="sticky bg-token-border-light"></div></div></div><div class="w-full overflow-x-hidden overflow-y-auto"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span class="ͼt">r_ij</span><span></span><span class="ͼn">=</span><span></span><span class="ͼt">x_ij</span><span></span><span class="ͼn">/</span><span></span><span class="ͼt">sqrt</span><span>(</span><span class="ͼt">sum</span><span>(</span><span class="ͼt">x_j</span><span class="ͼn">^</span><span class="ͼq">2</span><span>))</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

### Step 2: Apply Weights

<pre class="overflow-visible! px-0!" data-start="5007" data-end="5034"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute inset-x-4 top-12 bottom-4"><div class="pointer-events-none sticky z-40 shrink-0 z-1!"><div class="sticky bg-token-border-light"></div></div></div><div class="w-full overflow-x-hidden overflow-y-auto"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span class="ͼt">v_ij</span><span></span><span class="ͼn">=</span><span></span><span class="ͼt">r_ij</span><span></span><span class="ͼn">*</span><span></span><span class="ͼt">w_j</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

### Step 3: Ideal Best & Worst

<pre class="overflow-visible! px-0!" data-start="5073" data-end="5140"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute inset-x-4 top-12 bottom-4"><div class="pointer-events-none sticky z-40 shrink-0 z-1!"><div class="sticky bg-token-border-light"></div></div></div><div class="w-full overflow-x-hidden overflow-y-auto"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span class="ͼv">Best</span><span>:</span><br/><span class="ͼn">-</span><span></span><span class="ͼt">max </span><span class="ͼn">for</span><span></span><span class="ͼt">benefit</span><br/><span class="ͼn">-</span><span></span><span class="ͼt">min </span><span class="ͼn">for</span><span></span><span class="ͼt">cost</span><br/><br/><span class="ͼv">Worst</span><span>:</span><br/><span class="ͼn">-</span><span></span><span class="ͼt">opposite</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

### Step 4: Distance

<pre class="overflow-visible! px-0!" data-start="5169" data-end="5223"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute inset-x-4 top-12 bottom-4"><div class="pointer-events-none sticky z-40 shrink-0 z-1!"><div class="sticky bg-token-border-light"></div></div></div><div class="w-full overflow-x-hidden overflow-y-auto"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span class="ͼt">d</span><span class="ͼn">+</span><span></span><span class="ͼn">=</span><span></span><span class="ͼt">distance to best</span><br/><span class="ͼt">d</span><span class="ͼn">-</span><span></span><span class="ͼn">=</span><span></span><span class="ͼt">distance to worst</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

### Step 5: Score

<pre class="overflow-visible! px-0!" data-start="5249" data-end="5281"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute inset-x-4 top-12 bottom-4"><div class="pointer-events-none sticky z-40 shrink-0 z-1!"><div class="sticky bg-token-border-light"></div></div></div><div class="w-full overflow-x-hidden overflow-y-auto"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span class="ͼt">score</span><span></span><span class="ͼn">=</span><span></span><span class="ͼt">d</span><span class="ͼn">-</span><span></span><span class="ͼr">/ (d+ + d-)</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

## Final:

<pre class="overflow-visible! px-0!" data-start="5299" data-end="5329"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute inset-x-4 top-12 bottom-4"><div class="pointer-events-none sticky z-40 shrink-0 z-1!"><div class="sticky bg-token-border-light"></div></div></div><div class="w-full overflow-x-hidden overflow-y-auto"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span class="ͼt">product</span><span class="ͼn">.</span><span>score </span><span class="ͼn">=</span><span></span><span class="ͼq">0.82</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

## Sort:

<pre class="overflow-visible! px-0!" data-start="5346" data-end="5398"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute inset-x-4 top-12 bottom-4"><div class="pointer-events-none sticky z-40 shrink-0 z-1!"><div class="sticky bg-token-border-light"></div></div></div><div class="w-full overflow-x-hidden overflow-y-auto"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span class="ͼt">products</span><span class="ͼn">.</span><span>sort((</span><span class="ͼt">a</span><span>, </span><span class="ͼt">b</span><span>) => </span><span class="ͼt">b</span><span class="ͼn">.</span><span>score </span><span class="ͼn">-</span><span></span><span class="ͼt">a</span><span class="ͼn">.</span><span>score)</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

# 9. 🔌 API Specification

---

## POST `/api/v1/ranking/search`

---

## Flow:

<pre class="overflow-visible! px-0!" data-start="5486" data-end="5712"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute end-1.5 top-1 z-2 md:end-2 md:top-1"></div><div class="w-full overflow-x-hidden overflow-y-auto pe-11 pt-3"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span>Controller</span><br/><span>   ↓</span><br/><span>Search Service</span><br/><span>   ↓</span><br/><span>Repository (limit 200)</span><br/><span>   ↓</span><br/><span>Criteria (use precomputed)</span><br/><span>   ↓</span><br/><span>Weight selection:</span><br/><span>   - user</span><br/><span>   - default</span><br/><span>   - CRITIC</span><br/><span>   ↓</span><br/><span>Normalize weights</span><br/><span>   ↓</span><br/><span>TOPSIS</span><br/><span>   ↓</span><br/><span>Explanation</span><br/><span>   ↓</span><br/><span>Response</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

## Request:

<pre class="overflow-visible! px-0!" data-start="5732" data-end="5864"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute inset-x-4 top-12 bottom-4"><div class="pointer-events-none sticky z-40 shrink-0 z-1!"><div class="sticky bg-token-border-light"></div></div></div><div class="w-full overflow-x-hidden overflow-y-auto"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span>{</span><br/><span>  "query": </span><span class="ͼr">"iphone"</span><span>,</span><br/><span>  "filters": {},</span><br/><span>  "weights": {},</span><br/><span>  "weightMethod": </span><span class="ͼr">"default | custom | critic"</span><span>,</span><br/><span>  "limit": </span><span class="ͼq">150</span><br/><span>}</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

## Response:

<pre class="overflow-visible! px-0!" data-start="5885" data-end="6151"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute inset-x-4 top-12 bottom-4"><div class="pointer-events-none sticky z-40 shrink-0 z-1!"><div class="sticky bg-token-border-light"></div></div></div><div class="w-full overflow-x-hidden overflow-y-auto"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span>{</span><br/><span>  "success": </span><span class="ͼq">true</span><span>,</span><br/><span>  "message": </span><span class="ͼr">"Ranked successfully"</span><span>,</span><br/><span>  "data": {</span><br/><span>    "products": [</span><br/><span>      {</span><br/><span>        "id": </span><span class="ͼr">"..."</span><span>,</span><br/><span>        "score": </span><span class="ͼq">0.82</span><span>,</span><br/><span>        "rank": </span><span class="ͼq">1</span><span>,</span><br/><span>        "computed_scores": {},</span><br/><span>        "explanation": []</span><br/><span>      }</span><br/><span>    ]</span><br/><span>  },</span><br/><span>  "pagination": {}</span><br/><span>}</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

# 10. 🧾 Explanation Engine

---

## Logic:

Compare with averages:

<pre class="overflow-visible! px-0!" data-start="6227" data-end="6324"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute inset-x-4 top-12 bottom-4"><div class="pointer-events-none sticky z-40 shrink-0 z-1!"><div class="sticky bg-token-border-light"></div></div></div><div class="w-full overflow-x-hidden overflow-y-auto"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span class="ͼn">if</span><span> (</span><span class="ͼt">price</span><span></span><span class="ͼn"><</span><span></span><span class="ͼt">avgPrice</span><span>)</span><br/><span></span><span class="ͼr">"Cheaper than average"</span><br/><br/><span class="ͼn">if</span><span> (</span><span class="ͼt">rating</span><span></span><span class="ͼn">></span><span></span><span class="ͼt">avgRating</span><span>)</span><br/><span></span><span class="ͼr">"High rating"</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

# 11. ⚡ Performance Rules (STRICT)

---

* ❗ Never rank >200 products
* ❗ Always use precomputed scores
* ❗ Normalize weights every request
* ❗ Use indexes

---

# 12. 🧪 Validation (Joi)

---

<pre class="overflow-visible! px-0!" data-start="6525" data-end="6667"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute inset-x-4 top-12 bottom-4"><div class="pointer-events-none sticky z-40 shrink-0 z-1!"><div class="sticky bg-token-border-light"></div></div></div><div class="w-full overflow-x-hidden overflow-y-auto"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span class="ͼv">weights</span><span>: </span><span class="ͼt">Joi</span><span class="ͼn">.</span><span>object({</span><br/><span>  totalCost: </span><span class="ͼt">Joi</span><span class="ͼn">.</span><span>number(),</span><br/><span>  qualityIndex: </span><span class="ͼt">Joi</span><span class="ͼn">.</span><span>number(),</span><br/><span>  trust: </span><span class="ͼt">Joi</span><span class="ͼn">.</span><span>number(),</span><br/><span>  convenience: </span><span class="ͼt">Joi</span><span class="ͼn">.</span><span>number()</span><br/><span>})</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

# 13. 🔐 Security

---

* Rate limit ranking API
* Validate all inputs
* Sanitize queries
* Log requests (Winston)

---

# 14. 🏁 Final Execution Flow

---

<pre class="overflow-visible! px-0!" data-start="6831" data-end="7059"><div class="relative w-full mt-4 mb-1"><div class=""><div class="relative"><div class="h-full min-h-0 min-w-0"><div class="h-full min-h-0 min-w-0"><div class="border border-token-border-light border-radius-3xl corner-superellipse/1.1 rounded-3xl"><div class="h-full w-full border-radius-3xl bg-token-bg-elevated-secondary corner-superellipse/1.1 overflow-clip rounded-3xl lxnfua_clipPathFallback"><div class="pointer-events-none absolute end-1.5 top-1 z-2 md:end-2 md:top-1"></div><div class="w-full overflow-x-hidden overflow-y-auto pe-11 pt-3"><div class="relative z-0 flex max-w-full"><div id="code-block-viewer" dir="ltr" class="q9tKkq_viewer cm-editor z-10 light:cm-light dark:cm-light flex h-full w-full flex-col items-stretch ͼk ͼy"><div class="cm-scroller"><div class="cm-content q9tKkq_readonly"><span>User Search</span><br/><span>   ↓</span><br/><span>DB Filter</span><br/><span>   ↓</span><br/><span>Limit 200</span><br/><span>   ↓</span><br/><span>Fetch products</span><br/><span>   ↓</span><br/><span>Get computed_scores</span><br/><span>   ↓</span><br/><span>Select weights (default/custom/CRITIC)</span><br/><span>   ↓</span><br/><span>Normalize weights</span><br/><span>   ↓</span><br/><span>Run TOPSIS</span><br/><span>   ↓</span><br/><span>Generate explanation</span><br/><span>   ↓</span><br/><span>Return response</span></div></div></div></div></div></div></div></div></div><div class=""><div class=""></div></div></div></div></div></pre>

---

# 15. 🎯 Final Notes for Copilot / Devs

---

## ALWAYS:

✔ Use service layer

✔ Keep controller thin

✔ Follow response format

✔ Use precomputed scores

---

## NEVER:

❌ Compute criteria in controller

❌ Rank 1000+ products

❌ Skip normalization
