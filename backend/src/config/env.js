import dotenv from 'dotenv';

dotenv.config();

/**
 * Centralised, validated environment access.
 * Anything secret lives here on the server only — never shipped to the client.
 */
const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  corsOrigin: (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  sessionSecret: process.env.SESSION_SECRET || 'dev-insecure-secret-change-me',
  mongoUri: process.env.MONGO_URI || '',
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    redirectUri:
      process.env.GOOGLE_REDIRECT_URI ||
      'http://localhost:5000/api/auth/google/callback',
  },
  youtube: {
    redirectUri:
      process.env.YOUTUBE_REDIRECT_URI ||
      'http://localhost:5000/api/youtube/callback',
    apiKey: process.env.YOUTUBE_API_KEY || '',
  },
  ai: {
    provider: (process.env.AI_PROVIDER || 'gemini').toLowerCase(),
    geminiKey: process.env.GEMINI_API_KEY || '',
    openaiKey: process.env.OPENAI_API_KEY || '',
    openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  },
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  cookieSecure: String(process.env.COOKIE_SECURE) === 'true' ||
    process.env.NODE_ENV === 'production',
};

export default env;
