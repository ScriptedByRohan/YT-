import app from './src/app.js';
import { connectDB } from './src/config/db.js';
import env from './src/config/env.js';
import logger from './src/utils/logger.js';

async function start() {
  await connectDB();
  app.listen(env.port, () => {
    logger.info(`RoastMyTube backend listening on http://localhost:${env.port}`);
    logger.info(`CORS origins: ${env.corsOrigin.join(', ')}`);
    if (!env.google.clientId) {
      logger.warn(
        'GOOGLE_CLIENT_ID is not set — Google login will not work until configured in .env'
      );
    }
    if (env.ai.provider === 'gemini' && !env.ai.geminiKey) {
      logger.warn(
        'GEMINI_API_KEY is not set — AI roasts will return a clear "not configured" error until set.'
      );
    }
  });
}

start().catch((err) => {
  logger.error('Fatal startup error:', err);
  process.exit(1);
});
