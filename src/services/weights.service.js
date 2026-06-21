/**
 * WeightsService
 *
 * Generates weights for MCDM ranking.
 * Supports:
 *  - default weights
 *  - user-provided custom weights (normalized)
 *  - CRITIC objective weights
 */

const DEFAULT_WEIGHTS = Object.freeze({
  totalCost: 0.4,
  qualityIndex: 0.3,
  trust: 0.2,
  convenience: 0.1,
});

const CRITERIA_KEYS = Object.freeze(["totalCost", "qualityIndex", "trust", "convenience"]);

const EPSILON = 1e-12;

class WeightsService {
  /**
   * Returns mandatory default weights.
   *
   * @returns {{ totalCost: number, qualityIndex: number, trust: number, convenience: number }}
   */
  getDefaultWeights() {
    return { ...DEFAULT_WEIGHTS };
  }

  /**
   * Normalizes a weights object to sum to 1. Missing keys are treated as 0.
   *
   * @param {Partial<Record<string, number>>} weights
   * @returns {{ totalCost: number, qualityIndex: number, trust: number, convenience: number }}
   */
  normalizeCustomWeights(weights = {}) {
    const raw = {};
    let sum = 0;

    for (const key of CRITERIA_KEYS) {
      const value = Number(weights[key]) || 0;
      raw[key] = value;
      sum += value;
    }

    // If user provided all zeros, fall back to defaults.
    if (sum <= EPSILON) {
      return this.getDefaultWeights();
    }

    const normalized = {};
    for (const key of CRITERIA_KEYS) {
      normalized[key] = raw[key] / sum;
    }

    return normalized;
  }

  /**
   * Calculate CRITIC weights from a decision matrix.
   *
   * CRITIC steps (per spec):
   * 1) Build matrix
   * 2) Compute std deviation of each criterion
   * 3) Compute correlation matrix (Pearson)
   * 4) Information measure: Cj = σj * Σ(1 - rjk)
   * 5) Normalize: wj = Cj / Σ(Cj)
   *
   * Notes:
   * - CRITIC assumes all criteria are benefit-type for correlation/std purposes.
   * - Handle constant columns by making σj=0, producing Cj=0.
   *
   * @param {number[][]} matrix - m x n matrix.
   * @returns {{ totalCost: number, qualityIndex: number, trust: number, convenience: number }}
   */
  calculateCriticWeights(matrix) {
    if (!Array.isArray(matrix) || matrix.length === 0) {
      return this.getDefaultWeights();
    }

    const m = matrix.length;
    const n = matrix[0].length;

    if (n !== CRITERIA_KEYS.length) {
      throw new Error("CRITIC: matrix columns must match criteria count (4)");
    }

    // Min-Max Scale the decision matrix columns to the range [0, 1] before calculations
    const minMax = [];
    for (let j = 0; j < n; j += 1) {
      let min = Infinity;
      let max = -Infinity;
      for (let i = 0; i < m; i += 1) {
        const val = Number(matrix[i][j]) || 0;
        if (val < min) min = val;
        if (val > max) max = val;
      }
      minMax.push({ min, max });
    }

    const scaledMatrix = [];
    for (let i = 0; i < m; i += 1) {
      scaledMatrix[i] = [];
      for (let j = 0; j < n; j += 1) {
        const { min, max } = minMax[j];
        const range = max - min;
        
        if (range <= EPSILON) {
          scaledMatrix[i][j] = 1.0;
        } else {
          const val = Number(matrix[i][j]) || 0;
          if (j === 0) {
            // totalCost is a cost criterion (lower is better), invert it
            scaledMatrix[i][j] = (max - val) / range;
          } else {
            // Benefit criteria (higher is better)
            scaledMatrix[i][j] = (val - min) / range;
          }
        }
      }
    }

    // Column means (on scaled matrix)
    const means = new Array(n).fill(0);
    for (let j = 0; j < n; j += 1) {
      let sum = 0;
      for (let i = 0; i < m; i += 1) sum += scaledMatrix[i][j];
      means[j] = sum / m;
    }

    // Std dev (on scaled matrix)
    const std = new Array(n).fill(0);
    for (let j = 0; j < n; j += 1) {
      let sumSq = 0;
      for (let i = 0; i < m; i += 1) {
        const diff = scaledMatrix[i][j] - means[j];
        sumSq += diff * diff;
      }
      std[j] = Math.sqrt(sumSq / m);
    }

    // Correlation matrix (Pearson on scaled matrix)
    const corr = new Array(n);
    for (let j = 0; j < n; j += 1) {
      corr[j] = new Array(n).fill(0);
    }

    for (let j = 0; j < n; j += 1) {
      for (let k = 0; k < n; k += 1) {
        if (j === k) {
          corr[j][k] = 1;
          continue;
        }

        const denom = std[j] * std[k];
        if (denom <= EPSILON) {
          corr[j][k] = 0;
          continue;
        }

        let cov = 0;
        for (let i = 0; i < m; i += 1) {
          const xj = scaledMatrix[i][j] - means[j];
          const xk = scaledMatrix[i][k] - means[k];
          cov += xj * xk;
        }

        cov /= m;
        corr[j][k] = cov / denom;
      }
    }

    // Information measure
    const C = new Array(n).fill(0);
    for (let j = 0; j < n; j += 1) {
      let sumConflict = 0;
      for (let k = 0; k < n; k += 1) {
        if (j === k) continue;
        sumConflict += 1 - corr[j][k];
      }

      C[j] = std[j] * sumConflict;
    }

    const sumC = C.reduce((acc, v) => acc + (Number.isFinite(v) ? v : 0), 0);
    if (sumC <= EPSILON) {
      return this.getDefaultWeights();
    }

    const out = {};
    for (let j = 0; j < n; j += 1) {
      out[CRITERIA_KEYS[j]] = C[j] / sumC;
    }

    return out;
  }

  /**
   * Converts a weights object into a numeric array matching criteria order.
   *
   * @param {{ totalCost: number, qualityIndex: number, trust: number, convenience: number }} weights
   * @returns {number[]}
   */
  toArray(weights) {
    return CRITERIA_KEYS.map((k) => Number(weights[k]) || 0);
  }

  /**
   * Returns criteria keys in the fixed order used by matrix building.
   *
   * @returns {string[]}
   */
  getCriteriaKeys() {
    return [...CRITERIA_KEYS];
  }
}

module.exports = WeightsService;
