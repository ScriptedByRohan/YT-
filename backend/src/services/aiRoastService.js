import axios from 'axios';
import env from '../config/env.js';
import logger from '../utils/logger.js';

/**
 * AI Roast Engine.
 * Sends a structured SUMMARY (never raw private data) to the configured provider
 * and parses a consistent JSON roast. Supports Gemini and OpenAI.
 *
 * Intensity controls how savage the tone is: friendly | savage | brutal.
 */

const GEMINI_MODEL = 'gemini-1.5-flash';
const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models';

const INTENSITY_GUIDANCE = {
  friendly:
    'Tone: playful and light. Tease affectionately like a friend. No real cruelty.',
  savage:
    'Tone: witty, cutting, and sarcastic. Punchy burns but ultimately fair and funny.',
  brutal:
    'Tone: absolutely brutal, merciless, and hilarious. Maximum savagery while staying clever — never hateful, bigoted, or threatening.',
};

/**
 * Build the analysis prompt. We send only the summary stats, channel names and
 * short video titles — no private watch history or personal messages.
 */
function buildPrompt(summary, intensity) {
  const dataBlock = JSON.stringify(
    {
      subscriptionCount: summary.subscriptionCount,
      likedVideoCount: summary.likeCount,
      subscriptions: summary.channelTitles,
      likedVideoTitles: summary.likedTitles,
      mostLikedChannels: summary.topLikedChannels,
      topCategories: summary.topCategories,
    },
    null,
    2
  );

  return `You are "RoastBot", a hilarious, sarcastic comedy writer for an app called RoastMyTube.
Your job: roast a user based ONLY on their YouTube activity summarized below.

INTENSITY: ${intensity.toUpperCase()}
${INTENSITY_GUIDANCE[intensity] || INTENSITY_GUIDANCE.savage}

RULES:
- Stay funny and clever. NEVER be racist, sexist, homophobic, ableist, or threatening.
- Base observations on the data provided; do not invent fake subscriptions.
- Be specific to THIS user's channels/titles, not generic.
- Keep each roast 1-3 sentences.
- Output ONLY valid minified JSON matching this schema:
{
  "roastScore": <integer 0-100, how roasted they are>,
  "funnyPersonality": "<one witty sentence describing their online personality>",
  "mostEmbarrassingSubscription": "<the single most embarrassing channel they follow>",
  "mostQuestionableLike": "<the single most questionable liked video>",
  "verdict": "<one final, memorable, brutal-but-funny verdict>",
  "categories": [
    {"id":"personality","title":"Personality Roast","content":"..."},
    {"id":"subscription","title":"Subscription Roast","content":"..."},
    {"id":"likes","title":"Likes Roast","content":"..."},
    {"id":"digital","title":"Digital Personality","content":"..."},
    {"id":"verdict","title":"Brutal Verdict","content":"..."}
  ]
}

YOUTUBE SUMMARY:
${dataBlock}`;
}

function extractJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    const m = text.match(/\{[\s\S]*\}/);
    if (m) return JSON.parse(m[0]);
    throw new Error('AI returned an unparseable response.');
  }
}

function validateRoast(obj) {
  if (!obj || typeof obj !== 'object') throw new Error('Invalid roast payload.');
  const required = ['roastScore', 'verdict', 'categories'];
  for (const k of required)
    if (!(k in obj)) throw new Error(`Roast missing field: ${k}`);
  if (!Array.isArray(obj.categories) || obj.categories.length < 5)
    throw new Error('Roast categories incomplete.');
  obj.roastScore = Math.max(0, Math.min(100, Number(obj.roastScore) || 0));
  return obj;
}

async function generateWithGemini(prompt) {
  const url = `${GEMINI_ENDPOINT}/${GEMINI_MODEL}:generateContent?key=${env.ai.geminiKey}`;
  const body = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: { responseMimeType: 'application/json', temperature: 0.9 },
  };
  const { data } = await axios.post(url, body, { timeout: 60000 });
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Gemini returned an empty response.');
  return text;
}

async function generateWithOpenAI(prompt) {
  const url = 'https://api.openai.com/v1/chat/completions';
  const body = {
    model: env.ai.openaiModel,
    temperature: 0.9,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: 'You are RoastBot, a comedy roast writer. Reply only with JSON.' },
      { role: 'user', content: prompt },
    ],
  };
  const { data } = await axios.post(url, body, {
    timeout: 60000,
    headers: {
      Authorization: `Bearer ${env.ai.openaiKey}`,
      'Content-Type': 'application/json',
    },
  });
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error('OpenAI returned an empty response.');
  return text;
}

/**
 * Generate a roast. Throws a clear, actionable error when the provider is
 * not configured (we never silently substitute fake/mock data).
 */
export async function generateRoast(summary, intensity = 'savage') {
  if (env.ai.provider === 'gemini') {
    if (!env.ai.geminiKey) {
      const e = new Error(
        'AI provider (Gemini) is not configured. Set GEMINI_API_KEY in the backend .env to enable roasts.'
      );
      e.status = 503;
      e.code = 'ai_not_configured';
      throw e;
    }
    const text = await generateWithGemini(buildPrompt(summary, intensity));
    return validateRoast(extractJson(text));
  }

  if (env.ai.provider === 'openai') {
    if (!env.ai.openaiKey) {
      const e = new Error(
        'AI provider (OpenAI) is not configured. Set OPENAI_API_KEY in the backend .env to enable roasts.'
      );
      e.status = 503;
      e.code = 'ai_not_configured';
      throw e;
    }
    const text = await generateWithOpenAI(buildPrompt(summary, intensity));
    return validateRoast(extractJson(text));
  }

  const e = new Error(`Unknown AI_PROVIDER "${env.ai.provider}". Use "gemini" or "openai".`);
  e.status = 500;
  throw e;
}

export default { generateRoast };
