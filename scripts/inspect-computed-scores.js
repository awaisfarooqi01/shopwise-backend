#!/usr/bin/env node
/**
 * Inspect computed_scores quickly.
 *
 * Usage:
 *   node scripts/inspect-computed-scores.js
 */

const mongoose = require("mongoose");

const config = require("../src/config");
const { logger } = require("../src/utils/logger");

require("../src/models");

const Product = mongoose.model("Product");

async function main() {
  try {
    await mongoose.connect(config.mongodb.uri, config.mongodb.options);

    const countWithComputed = await Product.countDocuments({
      is_active: true,
      "computed_scores.lastComputedAt": { $ne: null },
    });

    const sample = await Product.find({
      is_active: true,
      "computed_scores.lastComputedAt": { $ne: null },
    })
      .sort({ "computed_scores.lastComputedAt": -1 })
      .limit(5)
      .select(
        [
          "name",
          "platform_name",
          "price",
          "sale_price",
          "shipping_cost",
          "average_rating",
          "review_count",
          "positive_percent",
          "condition",
          "availability",
          "delivery_time",
          "computed_scores",
        ].join(" ")
      )
      .lean();

    logger.info(`countWithComputed=${countWithComputed}`);
    // Print plain JSON for easy verification
    // eslint-disable-next-line no-console
    console.log(JSON.stringify(sample, null, 2));

    await mongoose.disconnect();
  } catch (error) {
    logger.error(`inspect-computed-scores failed: ${error.message}`);
    logger.error(error.stack);
    process.exit(1);
  }
}

main();
