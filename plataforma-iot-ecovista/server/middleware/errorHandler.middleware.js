/**
 * Middleware centralizado para manejo de errores
 */
const logger = require('../utils/logger');
const config = require('../config/environment');

class AppError extends Error {
  constructor(message, statusCode, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}

const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // Log error
  logger.logError(error, req);

  // Mongoose bad ObjectId
  if (err.name === 'CastError') {
    const message = 'Recurso no encontrado';
    error = new AppError(message, 404);
  }

  // PostgreSQL duplicate key
  if (err.code === '23505') {
    const message = 'Recurso duplicado';
    error = new AppError(message, 400);
  }

  // PostgreSQL foreign key violation
  if (err.code === '23503') {
    const message = 'Referencia inválida';
    error = new AppError(message, 400);
  }

  // PostgreSQL not null violation
  if (err.code === '23502') {
    const message = 'Campo requerido faltante';
    error = new AppError(message, 400);
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    const message = 'Token inválido';
    error = new AppError(message, 401);
  }

  if (err.name === 'TokenExpiredError') {
    const message = 'Token expirado';
    error = new AppError(message, 401);
  }

  // Validation errors (Joi)
  if (err.isJoi) {
    const message = err.details.map(detail => detail.message).join(', ');
    error = new AppError(message, 400);
  }

  // Default error
  const statusCode = error.statusCode || 500;
  const message = error.message || 'Error del servidor';

  res.status(statusCode).json({
    success: false,
    error: message,
    ...(config.nodeEnv === 'development' && {
      stack: err.stack,
      details: error
    })
  });
};

// 404 handler
const notFound = (req, res, next) => {
  const error = new AppError(`Ruta ${req.originalUrl} no encontrada`, 404);
  next(error);
};

module.exports = {
  AppError,
  errorHandler,
  notFound
};
