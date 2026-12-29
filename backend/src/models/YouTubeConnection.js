import mongoose from 'mongoose';
import { encrypt, decrypt } from '../utils/encryption.js';

/**
 * Stores the user's YouTube authorization. OAuth tokens are ENCRYPTED at rest.
 * We keep only what's needed to (a) call the API and (b) let the user revoke.
 */
const youtubeConnectionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['connected', 'revoked', 'error'],
      default: 'connected',
    },
    // Encrypted OAuth 2.0 tokens (access + refresh).
    encryptedAccessToken: { type: String },
    encryptedRefreshToken: { type: String },
    accessTokenExpiresAt: { type: Date },
    grantedScopes: [{ type: String }],
    // Snapshot of profile-ish info surfaced in the UI (no raw watch history).
    channelTitle: { type: String },
    profileAvatar: { type: String },
  },
  { timestamps: true }
);

// Encrypted getters/setters so callers use plain strings transparently.
youtubeConnectionSchema.virtual('accessToken').get(function () {
  return this.encryptedAccessToken ? decrypt(this.encryptedAccessToken) : null;
});
youtubeConnectionSchema.virtual('refreshToken').get(function () {
  return this.encryptedRefreshToken ? decrypt(this.encryptedRefreshToken) : null;
});
youtubeConnectionSchema.virtual('accessToken').set(function (v) {
  this.encryptedAccessToken = v ? encrypt(v) : null;
});
youtubeConnectionSchema.virtual('refreshToken').set(function (v) {
  this.encryptedRefreshToken = v ? encrypt(v) : null;
});

youtubeConnectionSchema.set('toJSON', { virtuals: true });
youtubeConnectionSchema.set('toObject', { virtuals: true });

export default mongoose.models.YouTubeConnection ||
  mongoose.model('YouTubeConnection', youtubeConnectionSchema);
