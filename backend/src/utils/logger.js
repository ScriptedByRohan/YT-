/* Tiny leveled logger — replace with pino/winston in production if desired. */
const levels = { error: 0, warn: 1, info: 2, debug: 3 };
const current = process.env.LOG_LEVEL || (process.env.NODE_ENV === 'production' ? 'info' : 'debug');

function log(level, args) {
  if (levels[level] <= levels[current]) {
    const ts = new Date().toISOString();
    // eslint-disable-next-line no-console
    console[level === 'debug' ? 'log' : level](`[${ts}] ${level.toUpperCase()}`, ...args);
  }
}

export default {
  error: (...a) => log('error', a),
  warn: (...a) => log('warn', a),
  info: (...a) => log('info', a),
  debug: (...a) => log('debug', a),
};
