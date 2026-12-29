import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import User from '../models/User.js';
import {
  buildAuthUrl,
  generateState,
  exchangeCodeForTokens,
  fetchUserInfo,
  LOGIN_SCOPES,
} from '../services/googleOAuth.js';
import {
  setSessionCookie,
  clearSessionCookie,
} from '../middleware/auth.js';
import logger from '../utils/logger.js';

const STATE_COOKIE = 'rmt_oauth_state';
const STATE_TTL = 1000 * 60 * 10; // 10 min

function signState(claims) {
  return jwt.sign(claims, env.sessionSecret, { expiresIn: '10m' });
}
function verifyState(token) {
  return jwt.verify(token, env.sessionSecret);
}

function stateCookieOpts() {
  return {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: 'lax',
    path: '/',
    maxAge: STATE_TTL,
  };
}

/** Step 1: return a Google login URL and plant a CSRF state cookie. */
export function loginUrl(req, res) {
  const state = signState({ nonce: generateState(), purpose: 'login' });
  res.cookie(STATE_COOKIE, state, stateCookieOpts());
  const url = buildAuthUrl(LOGIN_SCOPES, env.google.redirectUri, jwt.decode(state).nonce);
  res.json({ url });
}

/** Google OAuth callback for LOGIN. */
export async function googleCallback(req, res) {
  const { code, state, error } = req.query;
  const stateCookie = req.cookies?.[STATE_COOKIE];

  if (error) {
    logger.warn('Google login denied:', error);
    return res.redirect(`${env.frontendUrl}/login?error=access_denied`);
  }
  if (!code || !state || !stateCookie) {
    return res.redirect(`${env.frontendUrl}/login?error=invalid_callback`);
  }

  try {
    const claims = verifyState(stateCookie);
    if (claims.purpose !== 'login' || claims.nonce !== state) {
      return res.redirect(`${env.frontendUrl}/login?error=state_mismatch`);
    }
    // Consume the state cookie.
    res.clearCookie(STATE_COOKIE, stateCookieOpts());

    if (!env.google.clientId || !env.google.clientSecret) {
      return res.redirect(`${env.frontendUrl}/login?error=oauth_not_configured`);
    }

    const tokens = await exchangeCodeForTokens(code, env.google.redirectUri);
    const profile = await fetchUserInfo(tokens.access_token);

    const user = await User.findOneAndUpdate(
      { googleId: profile.sub },
      {
        $set: {
          name: profile.name,
          email: profile.email,
          picture: profile.picture,
          givenName: profile.given_name,
          familyName: profile.family_name,
          lastLoginAt: new Date(),
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    setSessionCookie(res, user._id);
    return res.redirect(`${env.frontendUrl}/analysis`);
  } catch (err) {
    logger.error('Login callback failed:', err.message);
    return res.redirect(`${env.frontendUrl}/login?error=auth_failed`);
  }
}

/** Return the current authenticated user. */
export function me(req, res) {
  res.json({ user: req.user.toSafeJSON() });
}

/** Logout: clear the session cookie. */
export function logout(req, res) {
  clearSessionCookie(res);
  res.json({ success: true });
}
