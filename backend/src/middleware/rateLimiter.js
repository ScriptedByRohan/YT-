import rateLimit from 'express-rate-limit';
import env from '../config/env.js';

/**
 * Per-IP rate limiting. Stricter on auth/AI endpoints to prevent abuse.
 * In production use a shared store (Redis) behind the `store` option.
 */
export const standardLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please slow down.' },
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts, please try again later.' },
});

export const aiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: env.nodeEnv === 'production' ? 20 : 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Roast generation rate limit reached. Try again soon.' },
});
