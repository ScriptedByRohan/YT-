import axios from 'axios';
import env from '../config/env.js';
import {
  refreshAccessToken,
  normalizeGoogleError,
} from './googleOAuth.js';
import YouTubeConnection from '../models/YouTubeConnection.js';
import logger from '../utils/logger.js';

const YT = 'https://www.googleapis.com/youtube/v3';
const LIKED_PLAYLIST_ID = 'LL'; // "Liked videos" playlist for the authenticated user.

/**
 * Returns a valid access token, refreshing transparently if expired.
 * @param {YouTubeConnection} connection
 */
export async function getValidAccessToken(connection) {
  if (
    connection.accessToken &&
    connection.accessTokenExpiresAt &&
    connection.accessTokenExpiresAt.getTime() > Date.now() + 60_000
  ) {
    return connection.accessToken;
  }
  if (!connection.refreshToken) {
    const e = new Error('YouTube access expired and no refresh token is available. Please reconnect.');
    e.status = 401;
    e.code = 'token_expired';
    throw e;
  }
  const fresh = await refreshAccessToken(connection.refreshToken);
  connection.set('accessToken', fresh.access_token);
  if (fresh.refresh_token) connection.set('refreshToken', fresh.refresh_token);
  connection.accessTokenExpiresAt = new Date(
    Date.now() + (fresh.expires_in || 3600) * 1000
  );
  await connection.save();
  return connection.accessToken;
}

async function ytGet(path, { accessToken, params }) {
  try {
    const { data } = await axios.get(`${YT}/${path}`, {
      params,
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    return data;
  } catch (err) {
    if (err.response?.status === 401) {
      const e = new Error('YouTube authorization expired. Please reconnect your account.');
      e.status = 401;
      e.code = 'unauthorized';
      throw e;
    }
    if (err.response?.status === 403) {
      const reason = err.response?.data?.error?.errors?.[0]?.reason;
      const e = new Error(map403(reason));
      e.status = 403;
      e.code = reason || 'forbidden';
      throw e;
    }
    if (err.response?.status === 429) {
      const e = new Error('YouTube API quota exceeded. Please try again later.');
      e.status = 429;
      e.code = 'quotaExceeded';
      throw e;
    }
    throw normalizeGoogleError(err);
  }
}

function map403(reason) {
  switch (reason) {
    case 'quotaExceeded':
      return 'YouTube API quota exceeded. Please try again later.';
    case 'youtubeSignupRequired':
      return 'YouTube is not enabled for this Google account.';
    case 'forbidden':
    default:
      return 'Access to this YouTube data was not granted. Try reconnecting with the required permission.';
  }
}

/**
 * Fetch the user's subscriptions (channels they follow).
 */
export async function fetchSubscriptions(accessToken, maxResults = 50) {
  const out = [];
  let nextPageToken;
  let pages = 0;
  do {
    const data = await ytGet('subscriptions', {
      accessToken,
      params: {
        part: 'snippet', // channelTitle, description, thumbnails
        mine: true,
        maxResults: Math.min(maxResults, 50),
        pageToken: nextPageToken,
      },
    });
    for (const item of data.items || []) {
      const sn = item.snippet || {};
      out.push({
        channelId: sn.resourceId?.channelId,
        channelTitle: sn.title,
        description: sn.description || '',
        thumbnail: sn.thumbnails?.default?.url || null,
      });
    }
    nextPageToken = data.nextPageToken;
    pages++;
  } while (nextPageToken && pages < 5 && out.length < maxResults);
  return out;
}

/**
 * Fetch liked videos for the authenticated user via the "LL" playlist.
 * Returns [] when unavailable (some accounts restrict this) — handled gracefully.
 */
export async function fetchLikedVideos(accessToken, maxResults = 30) {
  try {
    const playlist = await ytGet('playlistItems', {
      accessToken,
      params: {
        part: 'snippet',
        playlistId: LIKED_PLAYLIST_ID,
        maxResults: Math.min(maxResults, 50),
      },
    });
    const items = playlist.items || [];
    const videoIds = items
      .map((i) => i.snippet?.resourceId?.videoId)
      .filter(Boolean);
    if (videoIds.length === 0) return [];

    // Enrich with video details (title + channel).
    const details = await ytGet('videos', {
      accessToken,
      params: {
        part: 'snippet',
        id: videoIds.join(','),
        maxResults: 50,
      },
    });
    return (details.items || []).map((v) => ({
      videoId: v.id,
      title: v.snippet?.title || '',
      description: v.snippet?.description || '',
      channelTitle: v.snippet?.channelTitle || '',
      thumbnail: v.snippet?.thumbnails?.default?.url || null,
    }));
  } catch (err) {
    // Liked-video playlist access is frequently restricted; degrade gracefully.
    logger.warn('Liked videos unavailable:', err.message);
    return [];
  }
}

/**
 * Resolve topic categories for a set of channel IDs using channels.list
 * (topicDetails.topicCategories are Wikipedia URLs — we simplify them).
 */
export async function fetchChannelTopics(accessToken, channelIds) {
  const unique = [...new Set(channelIds.filter(Boolean))].slice(0, 50);
  if (unique.length === 0) return {};
  try {
    const data = await ytGet('channels', {
      accessToken,
      params: { part: 'topicDetails', id: unique.join(','), maxResults: 50 },
    });
    const map = {};
    for (const ch of data.items || []) {
      const topics = ch.topicDetails?.topicCategories || [];
      map[ch.id] = topics.map(simplifyTopic);
    }
    return map;
  } catch {
    return {};
  }
}

function simplifyTopic(url) {
  // e.g. https://en.wikipedia.org/wiki/Technology -> Technology
  const last = String(url).split('/').pop() || '';
  return decodeURIComponent(last).replace(/_/g, ' ');
}

/**
 * Build a compact, analysis-ready summary from raw YouTube data.
 * We deliberately store NO raw video bodies beyond short titles/categories.
 */
export function buildSummary({ subscriptions, likedVideos, topics }) {
  const channelTitles = subscriptions.map((s) => s.channelTitle).filter(Boolean);
  const likedTitles = likedVideos.map((v) => v.title).filter(Boolean);
  const likedChannels = likedVideos.map((v) => v.channelTitle).filter(Boolean);

  // Aggregate topic categories across subscribed channels.
  const categoryCounts = {};
  Object.values(topics || {})
    .flat()
    .forEach((c) => {
      if (c) categoryCounts[c] = (categoryCounts[c] || 0) + 1;
    });
  const topCategories = Object.entries(categoryCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([c]) => c);

  // Channel frequency in liked videos (who you actually watch).
  const likeChannelCounts = {};
  likedChannels.forEach((c) => (likeChannelCounts[c] = (likeChannelCounts[c] || 0) + 1));
  const topLikedChannels = Object.entries(likeChannelCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([c]) => c);

  return {
    subscriptionCount: subscriptions.length,
    likeCount: likedVideos.length,
    channelTitles,
    likedTitles,
    topCategories,
    topLikedChannels,
  };
}

export { LIKED_PLAYLIST_ID };
