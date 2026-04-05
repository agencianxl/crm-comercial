const logger = require('./logger');

class AppError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

class NotFoundError extends AppError {
  constructor(resource = 'Recurso') {
    super(`${resource} não encontrado`, 404);
  }
}

function errorHandler(err, req, res, _next) {
  const statusCode = err.statusCode || 500;
  const message = err.statusCode ? err.message : 'Erro interno do servidor';

  if (statusCode >= 500) {
    logger.error('Erro não tratado', { error: err.message, stack: err.stack, path: req.path });
  } else {
    logger.warn('Erro de requisição', { error: err.message, path: req.path });
  }

  res.status(statusCode).json({ error: message });
}

module.exports = { AppError, NotFoundError, errorHandler };
