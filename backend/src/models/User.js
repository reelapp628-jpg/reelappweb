/**
 * Mongoose model for accounts (business + creator), with password hashing helpers and embedded settings.
 */
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const settingsSchema = new mongoose.Schema(
  {
    pushBooking: { type: Boolean, default: true },
    pushMessages: { type: Boolean, default: true },
    offers: { type: Boolean, default: true },
    theme: { type: String, enum: ['light', 'dark', 'system'], default: 'light' },
    language: { type: String, default: 'English' },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: { type: String, required: false, select: false },
    auth0Sub: { type: String, select: false },
    phone: { type: String, default: '', trim: true },
    businessName: { type: String, default: '', trim: true },
    businessType: { type: String, default: '', trim: true },
    state: { type: String, default: '', trim: true },
    city: { type: String, default: '', trim: true },
    area: { type: String, default: '', trim: true },
    bio: { type: String, default: '', maxlength: 400 },
    avatar: { type: String, default: '' },
    role: {
      type: String,
      enum: ['business', 'creator'],
      default: 'business',
      index: true,
    },
    influencer: { type: String, ref: 'Influencer', default: null },
    payoutUpi: { type: String, default: '', trim: true },
    // Creators can go negative when platform fees from cash bookings exceed
    // their balance; customers can never spend more than they hold.
    walletBalance: { type: Number, default: 0 },
    favorites: [{ type: String, ref: 'Influencer' }],
    settings: { type: settingsSchema, default: () => ({}) },
    lastActiveAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
  },
);

userSchema.index(
  { influencer: 1 },
  { unique: true, partialFilterExpression: { influencer: { $type: 'string' } } },
);
userSchema.index({ auth0Sub: 1 }, { unique: true, sparse: true });

userSchema.methods.setPassword = async function setPassword(password) {
  this.passwordHash = await bcrypt.hash(password, 10);
};

userSchema.methods.verifyPassword = function verifyPassword(password) {
  if (!this.passwordHash) return Promise.resolve(false);
  return bcrypt.compare(password, this.passwordHash);
};

module.exports = mongoose.model('User', userSchema);
