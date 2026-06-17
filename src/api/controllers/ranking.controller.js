/**
 * Ranking Controller
 *
 * Exposes MCDM ranking engine API.
 */

const RankingService = require("../../services/ranking/ranking.service");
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
      const userId = req.user?.id || req.user?._id;
      const result = await this.rankingService.rankSearch(req.body, userId);
      logger.info("Ranking search completed", {
        query: req.body?.query,
        returned: result?.pagination?.total,
        weightMethod: req.body?.weightMethod,
        userId,
      });

      return res.status(200).json({
        success: true,
        message: "Products ranked successfully",
        data: {
          products: result.products,
        },
        meta: result.meta,
        pagination: result.pagination,
      });
    } catch (error) {
      logger.error("Error in ranking controller", { message: error.message, stack: error.stack });
      next(error);
    }
  }
}

module.exports = new RankingController();
