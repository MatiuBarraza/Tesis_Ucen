/**
 * Middleware de validación y sanitización
 */
const Joi = require('joi');
const sanitizeHtml = require('sanitize-html');
const passwordValidator = require('../utils/passwordValidator');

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
      const errors = error.details.map(detail => {
        // Si el error es personalizado y tiene múltiples mensajes, expandirlos
        if (detail.type === 'any.custom' && detail.context?.message) {
          return {
            field: detail.path.join('.'),
            message: detail.context.message
          };
        }
        return {
          field: detail.path.join('.'),
          message: detail.message
        };
      });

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

  createUser: Joi.object({
    username: Joi.string().alphanum().min(3).max(50).required(),
    email: Joi.string().email().required()
      .messages({
        'string.email': 'El email debe ser válido',
        'any.required': 'El email es requerido'
      }),
    password: Joi.string().min(8).required()
      .custom((value, helpers) => {
        const validation = passwordValidator(value);
        if (!validation.isValid) {
          const errorMessage = validation.errors.join('. ');
          return helpers.error('any.custom', { message: errorMessage });
        }
        return value;
      })
      .messages({
        'any.custom': '{{#label}} {{#error.message}}',
        'any.required': 'La contraseña es requerida'
      }),
    display_name: Joi.string().min(1).max(100).trim().optional(),
    role: Joi.string().valid('admin', 'resident', 'viewer').optional()
  }),

  updateUser: Joi.object({
    email: Joi.string().email().optional(),
    username: Joi.string().min(3).max(50).trim().optional(),
    display_name: Joi.string().min(1).max(100).trim().optional()
  }),

  updateUserProfile: Joi.object({
    email: Joi.string().email().optional(),
    display_name: Joi.string().min(1).max(100).trim().optional()
  }),

  updateUserAdmin: Joi.object({
    email: Joi.string().email().optional(),
    username: Joi.string().min(3).max(50).trim().optional(),
    display_name: Joi.string().min(1).max(100).trim().optional()
  }),

  changePassword: Joi.object({
    currentPassword: Joi.string().required(),
    newPassword: Joi.string().min(8).required()
      .custom((value, helpers) => {
        const validation = passwordValidator(value);
        if (!validation.isValid) {
          const errorMessage = validation.errors.join('. ');
          return helpers.error('any.custom', { message: errorMessage });
        }
        return value;
      })
      .messages({
        'any.custom': '{{#label}} {{#error.message}}',
        'any.required': 'La nueva contraseña es requerida'
      }),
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
      .custom((value, helpers) => {
        const validation = passwordValidator(value);
        if (!validation.isValid) {
          const errorMessage = validation.errors.join('. ');
          return helpers.error('any.custom', { message: errorMessage });
        }
        return value;
      })
      .messages({
        'any.custom': '{{#label}} {{#error.message}}',
        'any.required': 'La nueva contraseña es requerida'
      })
  }),

  createRecommendation: Joi.object({
    user_id: Joi.alternatives()
      .try(
        Joi.number().integer().positive(),
        Joi.string().pattern(/^\d+$/).required()
      )
      .required()
      .custom((value, helpers) => {
        // Convertir string a número si es necesario
        const numValue = typeof value === 'string' ? parseInt(value, 10) : value;
        if (isNaN(numValue) || numValue <= 0) {
          return helpers.error('any.invalid');
        }
        return numValue;
      })
      .messages({
        'any.required': 'user_id es requerido',
        'any.invalid': 'user_id debe ser un número entero positivo válido'
      }),
    title: Joi.string().min(3).max(200).trim().required()
      .messages({
        'string.min': 'El título debe tener al menos 3 caracteres',
        'string.max': 'El título no puede tener más de 200 caracteres',
        'any.required': 'El título es requerido'
      }),
    description: Joi.string().min(10).max(1000).trim().required()
      .messages({
        'string.min': 'La descripción debe tener al menos 10 caracteres',
        'string.max': 'La descripción no puede tener más de 1000 caracteres',
        'any.required': 'La descripción es requerida'
      }),
    type: Joi.string().valid('general', 'electricity', 'water_gray', 'urgent').optional()
  }),

  updateRecommendation: Joi.object({
    title: Joi.string().min(3).max(200).trim().optional(),
    description: Joi.string().min(10).max(1000).trim().optional(),
    type: Joi.string().valid('general', 'electricity', 'water_gray', 'urgent').optional()
  })
};

module.exports = {
  validate,
  validateQuery,
  sanitize,
  schemas
};
