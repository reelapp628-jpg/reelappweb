/**
 * Mongoose model for a creator profile, including image, cover and portfolio
 * (portfolio is a list of image and/or video URLs).
 */
const mongoose = require('mongoose');

const influencerSchema = new mongoose.Schema(
  {
    _id: { type: String },
    name: { type: String, required: true, trim: true },
    handle: { type: String, required: true, unique: true, trim: true },
    gender: { type: String, enum: ['Female', 'Male'], required: true },
    state: { type: String, default: 'Chhattisgarh', trim: true, index: true },
    city: { type: String, required: true, index: true },
    area: { type: String, default: '' },
    categoryIds: [{ type: String, index: true }],
    followers: { type: String, default: '0' },
    followersCount: { type: Number, default: 0 },
    // Keep the formatted legacy field for existing clients; store the exact
    // numeric metric separately for sorting, validation, and future features.
    avgViews: { type: String, default: '0' },
    avgViewsCount: { type: Number, min: 0 },
    engagement: { type: String, default: '' },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviews: { type: Number, default: 0 },
    price: { type: Number, required: true, min: 0 },
    verified: { type: Boolean, default: false },
    active: { type: Boolean, default: false, index: true },
    image: { type: String, default: '' },
    cover: { type: String, default: '' },
    about: { type: String, default: '' },
    languages: [{ type: String }],
    responseTime: { type: String, default: 'Under 2 hours' },
    completedProjects: { type: Number, default: 0 },
    portfolio: [{ type: String }],
    online: { type: Boolean, default: false },
    popularity: { type: Number, default: 0, index: true },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id;
        delete ret.__v;
        return ret;
      },
    },
  },
);

influencerSchema.index({ popularity: -1 });
influencerSchema.index({ price: 1 });
influencerSchema.index({ rating: -1, reviews: -1, popularity: -1 });
influencerSchema.index({ city: 1, rating: -1, reviews: -1, popularity: -1 });

module.exports = mongoose.model('Influencer', influencerSchema);
