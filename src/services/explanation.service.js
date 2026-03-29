/**
 * ExplanationService
 *
 * Generates deterministic, human-readable explanations for MCDM ranking results.
 *
 * Per `docs/MCDM-ranking-engine.md`:
 * - Use batch averages as comparison baseline
 * - Produce explainable reasons (e.g., "Cheaper than average")
 */

const EPSILON = 1e-12;

class ExplanationService {
  /**
   * Compute batch averages for criteria.
   *
   * @param {Array<{ computed_scores?: { totalCost?: number, qualityIndex?: number, trust?: number, convenience?: number } }>} products
   * @returns {{ totalCost: number, qualityIndex: number, trust: number, convenience: number }}
   */
  calculateBatchAverages(products) {
    const totals = {
      totalCost: 0,
      qualityIndex: 0,
      trust: 0,
      convenience: 0,
    };

    const count = Array.isArray(products) ? products.length : 0;
    if (!count) return { ...totals };

    for (const p of products) {
      const scores = p?.computed_scores || {};
      totals.totalCost += Number(scores.totalCost) || 0;
      totals.qualityIndex += Number(scores.qualityIndex) || 0;
      totals.trust += Number(scores.trust) || 0;
      totals.convenience += Number(scores.convenience) || 0;
    }

    return {
      totalCost: totals.totalCost / count,
      qualityIndex: totals.qualityIndex / count,
      trust: totals.trust / count,
      convenience: totals.convenience / count,
    };
  }

  /**
   * Produce short, deterministic explanation tags and a summary.
   *
   * @param {{ computed_scores?: { totalCost?: number, qualityIndex?: number, trust?: number, convenience?: number } }} product
   * @param {{ totalCost: number, qualityIndex: number, trust: number, convenience: number }} averages
   * @returns {{ summary: string, tags: string[] }}
   */
  buildExplanation(product, averages) {
    const scores = product?.computed_scores || {};

    const totalCost = Number(scores.totalCost) || 0;
    const qualityIndex = Number(scores.qualityIndex) || 0;
    const trust = Number(scores.trust) || 0;
    const convenience = Number(scores.convenience) || 0;

    const tags = [];

    // Thresholds should be simple and deterministic. We use relative delta vs average.
    // For cost: lower is better.
    tags.push(this._explainRelativeCost(totalCost, averages.totalCost));
    tags.push(this._explainRelativeBenefit("Quality", qualityIndex, averages.qualityIndex));
    tags.push(this._explainRelativeBenefit("Trust", trust, averages.trust));
    tags.push(this._explainRelativeBenefit("Convenience", convenience, averages.convenience));

    const filtered = tags.filter(Boolean);
    return {
      summary: filtered.join(" • ") || "Balanced option",
      tags: filtered,
    };
  }

  /**
   * @private
   * @param {number} value
   * @param {number} avg
   * @returns {string}
   */
  _explainRelativeCost(value, avg) {
    if (!Number.isFinite(avg) || Math.abs(avg) <= EPSILON) return "Price info unavailable";

    const delta = (value - avg) / avg;
    if (delta <= -0.1) return "Cheaper than average";
    if (delta >= 0.1) return "More expensive than average";
    return "Near average price";
  }

  /**
   * @private
   * @param {string} label
   * @param {number} value
   * @param {number} avg
   * @returns {string}
   */
  _explainRelativeBenefit(label, value, avg) {
    if (!Number.isFinite(avg) || Math.abs(avg) <= EPSILON) return `${label}: unavailable`;

    const delta = (value - avg) / avg;
    if (delta >= 0.1) return `High ${label.toLowerCase()}`;
    if (delta <= -0.1) return `Low ${label.toLowerCase()}`;
    return `${label}: average`;
  }
}

module.exports = ExplanationService;
