import jwt from 'jsonwebtoken';
import axios from 'axios';
import env from '../config/env.js';
import User from '../models/User.js';
import YouTubeConnection from '../models/YouTubeConnection.js';
import {
  buildAuthUrl,
  generateState,
  exchangeCodeForTokens,
  fetchUserInfo,
  revokeToken,
  YOUTUBE_SCOPES,
} from '../services/googleOAuth.js';
import {
  getValidAccessToken,
  fetchSubscriptions,
  fetchLikedVideos,
  fetchChannelTopics,
  buildSummary,
} from '../services/youtubeService.js';
import logger from '../utils/logger.js';

const STATE_COOKIE = 'rmt_yt_state';
const STATE_TTL = 1000 * 60 * 10;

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

/** Step 1: return a YouTube authorization URL (distinct from login). */
export function connectUrl(req, res) {
  if (!env.google.clientId || !env.google.clientSecret) {
    return res.status(503).json({ error: 'Google OAuth is not configured on the server.' });
  }
  const state = signState({
    nonce: generateState(),
    purpose: 'youtube',
    uid: String(req.user._id),
  });
  res.cookie(STATE_COOKIE, state, stateCookieOpts());
  const url = buildAuthUrl(
    YOUTUBE_SCOPES,
    env.youtube.redirectUri,
    jwt.decode(state).nonce,
    'consent' // force consent so we get a refresh token
  );
  res.json({ url, scopes: YOUTUBE_SCOPES });
}

/** YouTube OAuth callback. */
export async function youtubeCallback(req, res) {
  const { code, state, error } = req.query;
  const stateCookie = req.cookies?.[STATE_COOKIE];

  if (error) {
    logger.warn('YouTube auth denied:', error);
    return res.redirect(`${env.frontendUrl}/analysis?youtube=denied`);
  }
  if (!code || !state || !stateCookie) {
    return res.redirect(`${env.frontendUrl}/analysis?youtube=invalid`);
  }

  try {
    const claims = verifyState(stateCookie);
    if (claims.purpose !== 'youtube' || claims.nonce !== state) {
      return res.redirect(`${env.frontendUrl}/analysis?youtube=state_mismatch`);
    }
    res.clearCookie(STATE_COOKIE, stateCookieOpts());

    const user = await User.findById(claims.uid);
    if (!user) return res.redirect(`${env.frontendUrl}/analysis?youtube=no_user`);

    const tokens = await exchangeCodeForTokens(code, env.youtube.redirectUri);

    // Try to learn the user's own channel title for display.
    let channelTitle;
    let profileAvatar;
    try {
      const { data } = await axios.get('https://www.googleapis.com/youtube/v3/channels', {
        params: { part: 'snippet', mine: true },
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      });
      channelTitle = data.items?.[0]?.snippet?.title;
      profileAvatar = data.items?.[0]?.snippet?.thumbnails?.default?.url;
    } catch {
      /* optional */
    }

    const expiresAt = new Date(
      Date.now() + (tokens.expires_in || 3600) * 1000
    );
    const grantedScopes = (tokens.scope || YOUTUBE_SCOPES.join(' ')).split(' ');

    await YouTubeConnection.findOneAndUpdate(
      { user: user._id },
      {
        $set: {
          user: user._id,
          status: 'connected',
          grantedScopes,
          accessTokenExpiresAt: expiresAt,
          channelTitle,
          profileAvatar,
        },
        $setOnInsert: {},
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).then(async (conn) => {
      // Set encrypted virtuals separately (they don't persist via $set path).
      conn.set('accessToken', tokens.access_token);
      if (tokens.refresh_token) conn.set('refreshToken', tokens.refresh_token);
      await conn.save();
    });

    return res.redirect(`${env.frontendUrl}/analysis?youtube=connected`);
  } catch (err) {
    logger.error('YouTube callback failed:', err.message);
    return res.redirect(`${env.frontendUrl}/analysis?youtube=error`);
  }
}

/** Current YouTube connection status + granted scopes. */
export async function status(req, res) {
  const conn = await YouTubeConnection.findOne({ user: req.user._id });
  if (!conn || conn.status !== 'connected') {
    return res.json({ connected: false });
  }
  res.json({
    connected: true,
    channelTitle: conn.channelTitle,
    profileAvatar: conn.profileAvatar,
    grantedScopes: conn.grantedScopes,
  });
}

/**
 * Preview EXACTLY what will be analyzed. Fetches counts + sample channel/like
 * titles and returns a transparent summary. No roast is generated here.
 */
export async function preview(req, res) {
  const conn = await YouTubeConnection.findOne({ user: req.user._id });
  if (!conn || conn.status !== 'connected') {
    return res.status(404).json({ error: 'YouTube account is not connected.' });
  }
  try {
    const accessToken = await getValidAccessToken(conn);
    const [subs, likes] = await Promise.all([
      fetchSubscriptions(accessToken, 50),
      fetchLikedVideos(accessToken, 30),
    ]);
    const topics = await fetchChannelTopics(
      accessToken,
      subs.map((s) => s.channelId)
    );
    const summary = buildSummary({ subscriptions: subs, likedVideos: likes, topics });

    res.json({
      willAnalyze: {
        subscriptionCount: summary.subscriptionCount,
        likeCount: summary.likeCount,
        sampleSubscriptions: summary.channelTitles.slice(0, 25),
        sampleLikedTitles: summary.likedTitles.slice(0, 25),
        topCategories: summary.topCategories,
        topLikedChannels: summary.topLikedChannels,
      },
      note: 'We analyze channel names, video titles and topic categories only. We never access your private watch history.',
    });
  } catch (err) {
    // Surface token/scope/quota errors cleanly to the client.
    return res.status(err.status || 500).json({ error: err.message, code: err.code });
  }
}

/** Refresh the stored YouTube access token. */
export async function refresh(req, res) {
  const conn = await YouTubeConnection.findOne({ user: req.user._id });
  if (!conn || !conn.refreshToken) {
    return res.status(400).json({ error: 'No refresh token available. Reconnect YouTube.' });
  }
  try {
    const fresh = await refreshAccessToken(conn.refreshToken);
    conn.set('accessToken', fresh.access_token);
    if (fresh.refresh_token) conn.set('refreshToken', fresh.refresh_token);
    conn.accessTokenExpiresAt = new Date(
      Date.now() + (fresh.expires_in || 3600) * 1000
    );
    await conn.save();
    res.json({ success: true });
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message });
  }
}

/** Disconnect & revoke YouTube access. */
export async function disconnect(req, res) {
  const conn = await YouTubeConnection.findOne({ user: req.user._id });
  if (!conn) return res.json({ success: true, revoked: false });

  const accessToken = conn.accessToken;
  const refreshToken = conn.refreshToken;
  // Best-effort revoke at Google.
  await revokeToken(accessToken);
  await revokeToken(refreshToken);

  conn.status = 'revoked';
  conn.set('accessToken', null);
  conn.set('refreshToken', null);
  conn.grantedScopes = [];
  await conn.save();

  res.json({ success: true, revoked: true });
}
