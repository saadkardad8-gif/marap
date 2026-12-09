import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, trim: true, minlength: 3, maxlength: 24 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    city: { type: String, trim: true, maxlength: 40, default: '' },
    bio: { type: String, trim: true, maxlength: 160, default: '' },
    favoriteArtist: { type: mongoose.Schema.Types.ObjectId, ref: 'Artist', default: null },
    avatarHue: { type: Number, default: () => Math.floor(Math.random() * 360) },
    xp: { type: Number, default: 0, min: 0 },
    stats: {
      gamesPlayed: { type: Number, default: 0 },
      answered: { type: Number, default: 0 },
      correct: { type: Number, default: 0 },
      perfectRounds: { type: Number, default: 0 },
      bestAnswerStreak: { type: Number, default: 0 },
      fastAnswers: { type: Number, default: 0 },
      dailiesPlayed: { type: Number, default: 0 },
      challengesPlayed: { type: Number, default: 0 },
    },
    dailyStreak: { count: { type: Number, default: 0 }, lastDate: { type: String, default: '' } },
    achievements: [{ key: String, unlockedAt: { type: Date, default: Date.now }, _id: false }],
    banned: { type: Boolean, default: false },
  },
  { timestamps: true }
);

userSchema.index({ xp: -1 });

userSchema.methods.setPassword = async function (plain) {
  this.passwordHash = await bcrypt.hash(plain, 12);
};
userSchema.methods.checkPassword = function (plain) {
  return bcrypt.compare(plain, this.passwordHash);
};
userSchema.methods.toPublic = function () {
  const o = this.toObject({ virtuals: false });
  delete o.passwordHash;
  delete o.__v;
  return o;
};

export const User = mongoose.model('User', userSchema);
