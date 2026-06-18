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

const rankingFiltersSchema = Joi.object({
  // New request keys
  priceMin: Joi.number().min(0),
  priceMax: Joi.number().min(0),
  ratingMin: Joi.number().min(0).max(5),
  ratingMax: Joi.number().min(0).max(5),
  reviewCountMin: Joi.number().integer().min(0),
  platformIds: Joi.array().items(Joi.string().pattern(/^[0-9a-fA-F]{24}$/)).max(50),
  availability: Joi.string().valid("in_stock", "out_of_stock", "limited", "pre_order"),

  // Reused existing filter keys
  category: Joi.string(),
  brand: Joi.string(),
  brandId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/),
  platform: Joi.string(),
  minPrice: Joi.number().min(0),
  maxPrice: Joi.number().min(0),
  condition: Joi.string().valid("new", "used", "refurbished"),
}).custom((value, helpers) => {
  const minPrice = value.minPrice ?? value.priceMin;
  const maxPrice = value.maxPrice ?? value.priceMax;
  if (Number.isFinite(minPrice) && Number.isFinite(maxPrice) && minPrice > maxPrice) {
    return helpers.error("any.invalid", { message: "priceMin/minPrice cannot be greater than priceMax/maxPrice" });
  }

  if (Number.isFinite(value.ratingMin) && Number.isFinite(value.ratingMax) && value.ratingMin > value.ratingMax) {
    return helpers.error("any.invalid", { message: "ratingMin cannot be greater than ratingMax" });
  }

  return value;
});

const sortingSchema = Joi.object({
  field: Joi.string()
    .valid(
      "relevance",
      "price",
      "rating",
      "average_rating",
      "reviewCount",
      "review_count",
      "name",
      "createdAt",
      "newest",
      "discount",
      "popularity",
      "totalCost",
      "qualityIndex",
      "trust",
      "convenience"
    )
    .default("relevance"),
  order: Joi.string().valid("asc", "desc").default("desc"),
}).default({ field: "relevance", order: "desc" });

const rankingSearchSchema = Joi.object({
  body: Joi.object({
    query: Joi.string().trim().min(1).required(),
    filters: rankingFiltersSchema.default({}),
    sorting: sortingSchema,
    limit: Joi.number().integer().min(1).max(200).default(150),
    page: Joi.number().integer().min(1).optional().default(1),
    weightMethod: Joi.string().valid("default", "custom", "critic").default("default"),
    weights: criteriaWeightsSchema.when("weightMethod", {
      is: "custom",
      then: criteriaWeightsSchema.required(),
      otherwise: criteriaWeightsSchema.optional(),
    }),
    semantic: Joi.boolean().optional(),
  }).required(),
});

module.exports = {
  rankingSearchSchema,
};
