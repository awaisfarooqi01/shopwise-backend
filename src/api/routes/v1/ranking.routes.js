/**
 * Ranking Routes
 *
 * MCDM ranking engine endpoints.
 */

const express = require("express");

const rankingController = require("../../controllers/ranking.controller");
const { validate } = require("../../middlewares/validate.middleware");
const { rankingSearchSchema } = require("../../validations/ranking.validation");
const { optionalAuth } = require("../../middlewares/auth.middleware");

const router = express.Router();

/**
 * @route   POST /api/v1/ranking/search
 * @desc    Rank search results using MCDM (TOPSIS) with default/custom/CRITIC weights
 * @access  Public
 */
router.post(
  "/search",
  optionalAuth,
  validate(rankingSearchSchema),
  rankingController.rankSearch.bind(rankingController)
);

module.exports = router;
