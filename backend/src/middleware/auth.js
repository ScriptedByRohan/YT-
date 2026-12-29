import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import User from '../models/User.js';
import { COOKIE_NAME, sessionCookieOptions } from '../utils/cookies.js';

/**
 * Issue a signed session JWT containing only the user id.
 */
export function issueSession(userId) {
  return jwt.sign({ sub: String(userId) }, env.sessionSecret, {
    expiresIn: '7d',
  });
}

/**
 * Set the HTTP-only session cookie on the response. Returns the token.
 */
export function setSessionCookie(res, userId) {
  const token = issueSession(userId);
  res.cookie(COOKIE_NAME, token, sessionCookieOptions());
  return token;
}

export function clearSessionCookie(res) {
  res.clearCookie(COOKIE_NAME, sessionCookieOptions());
}

/**
 * Protect routes: verify the session cookie and load the user.
 */
export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.[COOKIE_NAME];
    if (!token) return res.status(401).json({ error: 'Not authenticated.' });

    const payload = jwt.verify(token, env.sessionSecret);
    const user = await User.findById(payload.sub);
    if (!user) return res.status(401).json({ error: 'Account not found.' });

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Session invalid or expired.' });
  }
}

/** Lightweight auth: attaches user if present, but does not block. */
export async function optionalAuth(req, _res, next) {
  try {
    const token = req.cookies?.[COOKIE_NAME];
    if (token) {
      const payload = jwt.verify(token, env.sessionSecret);
      req.user = await User.findById(payload.sub);
    }
  } catch {
    /* ignore */
  }
  next();
}
