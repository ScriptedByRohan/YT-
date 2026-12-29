import YouTubeConnection from '../models/YouTubeConnection.js';
import Roast from '../models/Roast.js';
import {
  getValidAccessToken,
  fetchSubscriptions,
  fetchLikedVideos,
  fetchChannelTopics,
  buildSummary,
} from '../services/youtubeService.js';
import { generateRoast } from '../services/aiRoastService.js';
import { revokeToken } from '../services/googleOAuth.js';
import logger from '../utils/logger.js';

const INTENSITIES = ['friendly', 'savage', 'brutal'];

/**
 * Generate a roast for the authenticated user.
 * Flow: load connection -> gather YT data -> build summary -> call AI -> persist.
 */
export async function generate(req, res) {
  const intensity = INTENSITIES.includes(req.body?.intensity)
    ? req.body.intensity
    : 'savage';

  const conn = await YouTubeConnection.findOne({ user: req.user._id });
  if (!conn || conn.status !== 'connected') {
    return res
      .status(409)
      .json({ error: 'Connect your YouTube account first.', code: 'no_youtube' });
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

    if (summary.subscriptionCount === 0 && summary.likeCount === 0) {
      return res.status(422).json({
        error:
          'We could not find any accessible YouTube activity to roast. Try subscribing to or liking a few videos, then reconnect.',
        code: 'no_data',
      });
    }

    const roast = await generateRoast(summary, intensity);

    const doc = await Roast.create({
      user: req.user._id,
      youtubeConnection: conn._id,
      intensity,
      generatedBy: `ai:${process.env.AI_PROVIDER || 'gemini'}`,
      stats: {
        subscriptionCount: summary.subscriptionCount,
        likeCount: summary.likeCount,
        topCategories: summary.topCategories,
        topChannels: summary.channelTitles.slice(0, 10),
        mostEmbarrassingSubscription: roast.mostEmbarrassingSubscription,
        mostQuestionableLike: roast.mostQuestionableLike,
      },
      roastScore: roast.roastScore,
      verdict: roast.verdict,
      funnyPersonality: roast.funnyPersonality,
      categories: roast.categories,
    });

    res.status(201).json({ roast: doc.toSafeJSON() });
  } catch (err) {
    logger.error('Roast generation failed:', err.message);
    return res
      .status(err.status || 500)
      .json({ error: err.message, code: err.code || 'roast_failed' });
  }
}

/** List the user's past roasts (newest first). */
export async function history(req, res) {
  const roasts = await Roast.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50)
    .select('intensity roastScore createdAt stats.subscriptionCount stats.likeCount');
  res.json({ roasts });
}

/** Get a single roast by id (must belong to the user). */
export async function getOne(req, res) {
  const roast = await Roast.findOne({ _id: req.params.id, user: req.user._id });
  if (!roast) return res.status(404).json({ error: 'Roast not found.' });
  res.json({ roast: roast.toSafeJSON() });
}

/** Delete a single roast. */
export async function remove(req, res) {
  const roast = await Roast.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!roast) return res.status(404).json({ error: 'Roast not found.' });
  res.json({ success: true });
}

/**
 * Delete ALL of the user's stored data: roasts + the YouTube connection
 * (and revoke the token). Implements "right to be forgotten" within the app.
 */
export async function deleteAllData(req, res) {
  const conn = await YouTubeConnection.findOne({ user: req.user._id });
  if (conn) {
    await revokeToken(conn.accessToken);
    await revokeToken(conn.refreshToken);
    await YouTubeConnection.deleteMany({ user: req.user._id });
  }
  await Roast.deleteMany({ user: req.user._id });
  logger.info('Deleted all stored data for user', req.user._id);
  res.json({ success: true, deleted: true });
}
