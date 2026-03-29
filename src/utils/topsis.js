/**
 * TOPSIS utility for ranking.
 *
 * Implements the steps described in `docs/MCDM-ranking-engine.md`.
 */

const EPSILON = 1e-12;

/**
 * @typedef {Object} TopsisResult
 * @property {number[]} scores - Closeness coefficient for each alternative (0..1).
 * @property {number[]} dPlus - Distance to positive ideal.
 * @property {number[]} dMinus - Distance to negative ideal.
 * @property {number[]} best - Positive-ideal solution vector.
 * @property {number[]} worst - Negative-ideal solution vector.
 */

/**
 * Runs TOPSIS on a decision matrix.
 *
 * @param {number[][]} matrix - m x n matrix. Each row is an alternative, each column is a criterion.
 * @param {number[]} weights - n-length weights that sum to 1.
 * @param {Array<"benefit"|"cost">} criteriaTypes - n-length array defining each criterion type.
 * @returns {TopsisResult}
 */
function topsis(matrix, weights, criteriaTypes) {
  if (!Array.isArray(matrix) || matrix.length === 0) {
    return {
      scores: [],
      dPlus: [],
      dMinus: [],
      best: [],
      worst: [],
    };
  }

  const m = matrix.length;
  const n = matrix[0].length;

  if (!Array.isArray(weights) || weights.length !== n) {
    throw new Error("TOPSIS: weights length must match matrix columns");
  }

  if (!Array.isArray(criteriaTypes) || criteriaTypes.length !== n) {
    throw new Error("TOPSIS: criteriaTypes length must match matrix columns");
  }

  // Step 1: Vector normalization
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
      normalized[i][j] = (Number(matrix[i][j]) || 0) / denom[j];
    }
  }

  // Step 2: Apply weights
  const weighted = new Array(m);
  for (let i = 0; i < m; i += 1) {
    weighted[i] = new Array(n);
    for (let j = 0; j < n; j += 1) {
      weighted[i][j] = normalized[i][j] * (Number(weights[j]) || 0);
    }
  }

  // Step 3: Determine ideal best/worst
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
      best[j] = min;
      worst[j] = max;
    } else {
      best[j] = max;
      worst[j] = min;
    }
  }

  // Step 4: Distances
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

  // Step 5: Closeness coefficient
  const scores = new Array(m).fill(0);
  for (let i = 0; i < m; i += 1) {
    const denomScore = dPlus[i] + dMinus[i];
    scores[i] = denomScore > EPSILON ? dMinus[i] / denomScore : 0;
  }

  return {
    scores,
    dPlus,
    dMinus,
    best,
    worst,
  };
}

module.exports = {
  topsis,
};
