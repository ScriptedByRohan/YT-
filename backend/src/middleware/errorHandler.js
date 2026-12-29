import logger from '../utils/logger.js';

/**
 * Centralised error handler. Maps known operational errors to clean responses
 * and never leaks stack traces or secrets to the client.
 */
// eslint-disable-next-line no-unused-vars
export default function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  const code = err.code || 'server_error';

  if (status >= 500) {
    logger.error('Unhandled error:', err.stack || err.message);
  } else {
    logger.warn(`Client error [${code}] ${status}:`, err.message);
  }

  res.status(status).json({
    error: err.message || 'Something went wrong.',
    code,
    ...(process.env.NODE_ENV !== 'production' && status >= 500
      ? { detail: err.message }
      : {}),
  });
}
