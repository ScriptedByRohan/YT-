import mongoose from 'mongoose';

/**
 * A persisted roast. We store the *summary statistics* that were analyzed
 * (not raw YouTube data) plus the AI-generated roast, so the user can revisit
 * and delete their history.
 */
const roastCategorySchema = new mongoose.Schema(
  {
    id: { type: String, required: true }, // 'personality' | 'subscription' | ...
    title: { type: String, required: true },
    content: { type: String, required: true },
  },
  { _id: false }
);

const roastSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    youtubeConnection: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'YouTubeConnection',
    },
    intensity: {
      type: String,
      enum: ['friendly', 'savage', 'brutal'],
      default: 'savage',
    },
    // Summary statistics that fed the roast (NOT raw video data).
    stats: {
      subscriptionCount: { type: Number, default: 0 },
      likeCount: { type: Number, default: 0 },
      topCategories: [{ type: String }],
      topChannels: [{ type: String }],
      mostEmbarrassingSubscription: { type: String },
      mostQuestionableLike: { type: String },
    },
    verdict: { type: String },
    roastScore: { type: Number, min: 0, max: 100 },
    categories: [roastCategorySchema],
    funnyPersonality: { type: String },
    // Which AI provider produced this roast (auditability).
    generatedBy: { type: String },
  },
  { timestamps: true }
);

roastSchema.methods.toSafeJSON = function () {
  return {
    id: this._id,
    intensity: this.intensity,
    stats: this.stats,
    verdict: this.verdict,
    roastScore: this.roastScore,
    categories: this.categories,
    funnyPersonality: this.funnyPersonality,
    generatedBy: this.generatedBy,
    createdAt: this.createdAt,
  };
};

export default mongoose.models.Roast || mongoose.model('Roast', roastSchema);
