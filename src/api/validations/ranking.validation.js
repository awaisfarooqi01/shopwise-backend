/**
 * Ranking Validation Schemas
 */

const Joi = require("joi");

const criteriaWeightsSchema = Joi.object({
  totalCost: Joi.number().min(0).max(1),
  qualityIndex: Joi.number().min(0).max(1),
  trust: Joi.number().min(0).max(1),
  convenience: Joi.number().min(0).max(1),
}).min(1);

const rankingSearchSchema = Joi.object({
  body: Joi.object({
    query: Joi.string().trim().min(1).required(),
    filters: Joi.object({
      category: Joi.string(),
      brand: Joi.string(),
      brandId: Joi.string(),
      platform: Joi.string(),
      minPrice: Joi.number().min(0),
      maxPrice: Joi.number().min(0),
      availability: Joi.string(),
      condition: Joi.string(),
      ratingMin: Joi.number().min(0).max(5),
    }).default({}),
    limit: Joi.number().integer().min(1).max(200).default(150),
    weightMethod: Joi.string().valid("default", "custom", "critic").default("default"),
    weights: criteriaWeightsSchema.when("weightMethod", {
      is: "custom",
      then: criteriaWeightsSchema.required(),
      otherwise: criteriaWeightsSchema.optional(),
    }),
  }).required(),
});

module.exports = {
  rankingSearchSchema,
};
