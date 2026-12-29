import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    googleId: { type: String, required: true, unique: true, index: true },
    name: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
    picture: { type: String },
    givenName: { type: String },
    familyName: { type: String },
    // We never store raw Google credentials here. Sessions are cookie-based.
    lastLoginAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

userSchema.methods.toSafeJSON = function () {
  return {
    id: this._id,
    googleId: this.googleId,
    name: this.name,
    email: this.email,
    picture: this.picture,
  };
};

export default mongoose.models.User || mongoose.model('User', userSchema);
