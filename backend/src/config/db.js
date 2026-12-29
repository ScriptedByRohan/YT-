import mongoose from 'mongoose';
import env from './env.js';
import logger from '../utils/logger.js';

mongoose.set('strictQuery', true);

/**
 * Connect to MongoDB via Mongoose. If MONGO_URI is not provided we intentionally
 * do NOT crash the process: a lightweight in-memory fallback is used so the API
 * can boot for local smoke tests. The fallback is clearly dev-only.
 */
let usingFallback = false;

async function connectWithFallback() {
  if (env.mongoUri) {
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
    logger.info('MongoDB connected:', env.mongoUri.replace(/\/\/.*@/, '//***@'));
    return;
  }
  usingFallback = true;
  logger.warn(
    'MONGO_URI not set — using in-memory store (DEV ONLY). Data will not persist. Set MONGO_URI for production.'
  );
  await import('../utils/inMemoryStore.js').then((m) => m.installInMemoryStore(mongoose));
}

export async function connectDB() {
  try {
    await connectWithFallback();
  } catch (err) {
    logger.error('MongoDB connection failed:', err.message);
    // Do not exit in dev so the server can still start and report errors per-route.
    if (process.env.NODE_ENV === 'production') process.exit(1);
    usingFallback = true;
  }
}

export function isFallback() {
  return usingFallback;
}
