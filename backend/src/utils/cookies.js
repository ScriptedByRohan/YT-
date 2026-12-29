import env from '../config/env.js';

export const COOKIE_NAME = 'rmt_session';

/**
 * Options for the HTTP-only session cookie. Secure + SameSite=Lax defend
 * against CSRF and script access (document.cookie returns "" in the browser).
 */
export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: 'lax',
    path: '/',
    maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days
  };
}

export function clearCookieOptions() {
  return {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: 'lax',
    path: '/',
  };
}
