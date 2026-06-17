/**
 * Alert Validation Schemas
 * Joi validation schemas for alert endpoints
 */

const Joi = require('joi');

const createAlertSchema = Joi.object({
  product_id: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      'string.pattern.base': 'Please provide a valid product ID',
      'any.required': 'Product ID is required',
    }),

  alert_type: Joi.string()
    .valid('price_drop', 'back_in_stock', 'sale_event')
    .required()
    .messages({
      'any.only': 'Alert type must be price_drop, back_in_stock, or sale_event',
      'any.required': 'Alert type is required',
    }),

  target_price: Joi.number()
    .min(0)
    .when('alert_type', {
      is: 'price_drop',
      then: Joi.required(),
      otherwise: Joi.optional(),
    })
    .messages({
      'number.min': 'Target price cannot be negative',
      'any.required': 'Target price is required for price drop alerts',
    }),

  notification_channels: Joi.object({
    email: Joi.boolean().default(true),
    sms: Joi.boolean().default(false),
    push: Joi.boolean().default(true),
  }).optional(),
});

const getAlertsSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
});

const deleteAlertSchema = Joi.object({
  id: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      'string.pattern.base': 'Please provide a valid alert ID',
    }),
});

module.exports = {
  createAlertSchema,
  getAlertsSchema,
  deleteAlertSchema,
};
