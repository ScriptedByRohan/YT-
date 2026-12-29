import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import env from './config/env.js';
import logger from './utils/logger.js';

import authRoutes from './routes/authRoutes.js';
import youtubeRoutes from './routes/youtubeRoutes.js';
import roastRoutes from './routes/roastRoutes.js';
import notFound from './middleware/notFound.js';
import errorHandler from './middleware/errorHandler.js';
import { standardLimiter } from './middleware/rateLimiter.js';
import { isFallback } from './config/db.js';

const app = express();

// ---- Security headers ----
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// ---- CORS (cookie-based auth needs credentials + explicit origin) ----
app.use(
  cors({
    origin: env.corsOrigin,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
app.options('*', cors({ origin: env.corsOrigin, credentials: true }));

app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
if (env.nodeEnv !== 'test') app.use(morgan('dev'));

// Global rate limit (per IP).
app.use(standardLimiter);

// ---- Health / meta ----
app.get('/api/health', (_req, res) => res.json({ status: 'ok', ts: Date.now() }));

app.get('/api/meta', (_req, res) => {
  res.json({
    googleConfigured: Boolean(env.google.clientId && env.google.clientSecret),
    youtubeApiKeyConfigured: Boolean(env.youtube.apiKey),
    aiConfigured: Boolean(
      env.ai.provider === 'gemini' ? env.ai.geminiKey : env.ai.openaiKey
    ),
    aiProvider: env.ai.provider,
    usingFallbackStore: isFallback(),
  });
});

// ---- API routes ----
app.use('/api/auth', authRoutes);
app.use('/api/youtube', youtubeRoutes);
app.use('/api/roast', roastRoutes);

// ---- 404 + error handling ----
app.use(notFound);
app.use(errorHandler);

logger.debug('Express app initialised.');

export default app;
