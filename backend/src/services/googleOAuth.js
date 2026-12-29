import axios from 'axios';
import crypto from 'crypto';
import env from '../config/env.js';
import logger from '../utils/logger.js';

/**
 * Google OAuth 2.0 helpers.
 *
 * IMPORTANT: We keep TWO distinct authorization intents:
 *   1. Login  -> openid, email, profile  (who you are)
 *   2. YouTube -> youtube.readonly         (what you watch/subscribe to)
 * They are requested separately so the user explicitly consents to each and we
 * request the minimum scope at the right moment.
 */

const AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';
const USERINFO_ENDPOINT = 'https://www.googleapis.com/oauth2/v3/userinfo';
const REVOKE_ENDPOINT = 'https://oauth2.googleapis.com/revoke';

// ---- Scopes ----
export const LOGIN_SCOPES = ['openid', 'email', 'profile'];
export const YOUTUBE_SCOPES = ['https://www.googleapis.com/auth/youtube.readonly'];

const ERROR_MESSAGES = {
  invalid_client: 'Google OAuth client misconfigured (check GOOGLE_CLIENT_ID/SECRET).',
  invalid_grant: 'The authorization grant is invalid or expired. Please try again.',
  access_denied: 'Authorization was denied.',
  quotaExceeded: 'Google API quota exceeded. Try again later.',
};

function baseParams() {
  return {
    client_id: env.google.clientId,
    client_secret: env.google.clientSecret,
  };
}

/**
 * Build an authorization URL for a given set of scopes.
 * @param {string[]} scopes
 * @param {string} redirectUri
 * @param {string} state  opaque CSRF protection token
 * @param {string} [prompt] 'consent' forces re-consent (needed for refresh token)
 */
export function buildAuthUrl(scopes, redirectUri, state, prompt = 'select_account') {
  const params = new URLSearchParams({
    client_id: env.google.clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: scopes.join(' '),
    state,
    access_type: 'offline', // request a refresh token
    include_granted_scopes: 'true',
    prompt,
  });
  return `${AUTH_ENDPOINT}?${params.toString()}`;
}

export function generateState() {
  return crypto.randomBytes(24).toString('hex');
}

/**
 * Exchange an authorization code for tokens.
 */
export async function exchangeCodeForTokens(code, redirectUri) {
  const body = new URLSearchParams({
    ...baseParams(),
    code,
    grant_type: 'authorization_code',
    redirect_uri: redirectUri,
  });
  try {
    const { data } = await axios.post(TOKEN_ENDPOINT, body.toString(), {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
    return data; // { access_token, refresh_token?, expires_in, scope, token_type, id_token }
  } catch (err) {
    throw normalizeGoogleError(err);
  }
}

/**
 * Refresh an expired access token using a refresh token.
 * Returns a fresh token set (may omit refresh_token if unchanged).
 */
export async function refreshAccessToken(refreshToken) {
  const body = new URLSearchParams({
    ...baseParams(),
    refresh_token: refreshToken,
    grant_type: 'refresh_token',
  });
  try {
    const { data } = await axios.post(TOKEN_ENDPOINT, body.toString(), {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
    return data;
  } catch (err) {
    throw normalizeGoogleError(err);
  }
}

/**
 * Fetch the Google profile (login identity) using an access token.
 */
export async function fetchUserInfo(accessToken) {
  try {
    const { data } = await axios.get(USERINFO_ENDPOINT, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    return data; // { sub, name, email, picture, given_name, family_name }
  } catch (err) {
    throw normalizeGoogleError(err);
  }
}

/**
 * Revoke a token (access or refresh). Used for logout / disconnect.
 */
export async function revokeToken(token) {
  if (!token) return;
  try {
    await axios.post(
      REVOKE_ENDPOINT,
      new URLSearchParams({ token }).toString(),
      { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
    );
  } catch (err) {
    // Non-fatal: we still drop the local connection regardless.
    logger.warn('Token revoke failed:', err.response?.data || err.message);
  }
}

export function normalizeGoogleError(err) {
  const data = err.response?.data;
  const raw = data?.error || err.code || err.message;
  const message =
    ERROR_MESSAGES[raw] ||
    (typeof data === 'object' ? JSON.stringify(data) : raw) ||
    'Google authentication failed.';
  const status = err.response?.status || 500;
  const e = new Error(message);
  e.status = status;
  e.code = raw;
  return e;
}
