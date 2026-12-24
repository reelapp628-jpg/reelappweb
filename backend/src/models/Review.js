/**
 * Mongoose model for creator reviews.
 */
const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    influencer: { type: String, ref: 'Influencer', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    bookingCode: { type: String, trim: true, default: undefined },
    name: { type: String, required: true, trim: true },
    businessName: { type: String, default: '', trim: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    text: { type: String, required: true, trim: true, maxlength: 800 },
    date: { type: String, default: 'Just now' },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  },
);

reviewSchema.index({ influencer: 1, createdAt: -1 });
reviewSchema.index({ bookingCode: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model('Review', reviewSchema);
