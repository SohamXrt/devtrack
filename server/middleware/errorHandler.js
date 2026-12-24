const ApiError = require('../utils/ApiError');

function notFound(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

function errorHandler(error, req, res, next) {
  let statusCode = error.statusCode || error.status || 500;
  let message = error.message || 'Internal server error';

  if (error instanceof SyntaxError && Object.prototype.hasOwnProperty.call(error, 'body')) {
    statusCode = 400;
    message = 'Request body contains invalid JSON';
  } else if (statusCode === 413 || error.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request payload is too large';
  }
  let details = error.details;

  if (error.name === 'ValidationError') {
    statusCode = 400;
    message = 'Database validation failed';
    details = Object.values(error.errors).map((item) => ({ field: item.path, message: item.message }));
  } else if (error.code === 11000) {
    statusCode = 409;
    message = 'An account with this email already exists';
  } else if (error.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid resource id';
  }

  if (statusCode >= 500) console.error(error);
  res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 && process.env.NODE_ENV === 'production' ? 'Something went wrong' : message,
    ...(details ? { details } : {}),
    ...(process.env.NODE_ENV === 'development' && statusCode >= 500 ? { stack: error.stack } : {}),
  });
}

module.exports = { notFound, errorHandler };
