/**
 * Middleware de validación y sanitización
 */
const Joi = require('joi');
const sanitizeHtml = require('sanitize-html');

/**
 * Valida el request body contra un schema de Joi
 */
const validate = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));

      return res.status(400).json({
        success: false,
        error: 'Validación fallida',
        details: errors
      });
    }

    req.body = value;
    next();
  };
};

/**
 * Valida query parameters
 */
const validateQuery = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.query, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));

      return res.status(400).json({
        success: false,
        error: 'Parámetros de consulta inválidos',
        details: errors
      });
    }

    req.query = value;
    next();
  };
};

/**
 * Sanitiza strings HTML en el request body
 */
const sanitize = (req, res, next) => {
  if (req.body) {
    const sanitizeObject = (obj) => {
      for (const key in obj) {
        if (typeof obj[key] === 'string') {
          obj[key] = sanitizeHtml(obj[key], {
            allowedTags: [],
            allowedAttributes: {}
          });
        } else if (typeof obj[key] === 'object' && obj[key] !== null && !Array.isArray(obj[key])) {
          sanitizeObject(obj[key]);
        } else if (Array.isArray(obj[key])) {
          obj[key] = obj[key].map(item => {
            if (typeof item === 'string') {
              return sanitizeHtml(item, {
                allowedTags: [],
                allowedAttributes: {}
              });
            } else if (typeof item === 'object' && item !== null) {
              sanitizeObject(item);
              return item;
            }
            return item;
          });
        }
      }
    };

    sanitizeObject(req.body);
  }
  next();
};

// Schemas de validación comunes
const schemas = {
  login: Joi.object({
    username: Joi.string().min(3).max(50).required()
      .messages({
        'string.min': 'El usuario debe tener al menos 3 caracteres',
        'string.max': 'El usuario no puede tener más de 50 caracteres',
        'any.required': 'El usuario es requerido'
      }),
    password: Joi.string().min(6).required()
      .messages({
        'string.min': 'La contraseña debe tener al menos 6 caracteres',
        'any.required': 'La contraseña es requerida'
      })
  }),

  sensorReading: Joi.object({
    value: Joi.number().min(0).max(1000000).required()
      .messages({
        'number.min': 'El valor debe ser mayor o igual a 0',
        'number.max': 'El valor no puede ser mayor a 1,000,000',
        'any.required': 'El valor es requerido'
      }),
    timestamp: Joi.date().optional()
  }),

  createUser: Joi.object({
    username: Joi.string().alphanum().min(3).max(50).required(),
    email: Joi.string().email().required()
      .messages({
        'string.email': 'El email debe ser válido',
        'any.required': 'El email es requerido'
      }),
    password: Joi.string().min(8).required()
  }),

  updateUser: Joi.object({
    email: Joi.string().email().optional()
  }),

  changePassword: Joi.object({
    currentPassword: Joi.string().required(),
    newPassword: Joi.string().min(8).required(),
    confirmPassword: Joi.string().valid(Joi.ref('newPassword')).required()
      .messages({
        'any.only': 'Las contraseñas no coinciden'
      })
  }),

  passwordReset: Joi.object({
    email: Joi.string().email().required()
  }),

  passwordResetConfirm: Joi.object({
    token: Joi.string().required(),
    newPassword: Joi.string().min(8).required()
  })
};

module.exports = {
  validate,
  validateQuery,
  sanitize,
  schemas
};
