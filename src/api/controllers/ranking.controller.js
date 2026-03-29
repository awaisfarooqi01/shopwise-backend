/**
 * Ranking Controller
 *
 * Exposes MCDM ranking engine API.
 */

const RankingService = require("../../services/ranking/ranking.service");
const { successResponse } = require("../../utils/response");
const { logger } = require("../../utils/logger");

class RankingController {
  constructor() {
    this.rankingService = new RankingService();
  }

  /**
   * POST /api/v1/ranking/search
   *
   * Body:
   * - query (string)
   * - filters (object)
   * - limit (<=200)
   * - weightMethod: default|custom|critic
   * - weights (object) when weightMethod=custom
   */
  async rankSearch(req, res, next) {
    try {
      const result = await this.rankingService.rankSearch(req.body);
      logger.info("Ranking search completed", {
        query: req.body?.query,
        returned: result?.meta?.returned,
        weightMethod: req.body?.weightMethod,
      });

      return successResponse(res, result, "Ranking computed successfully", 200);
    } catch (error) {
      logger.error("Error in ranking controller", { message: error.message, stack: error.stack });
      next(error);
    }
  }
}

module.exports = new RankingController();
