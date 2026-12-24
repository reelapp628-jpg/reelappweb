/**
 * Mongoose model for a creator booking / request (status, payment, completion and earnings fields).
 */
const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    influencer: { type: String, ref: 'Influencer', required: true, index: true },
    promotionId: { type: String, default: 'reel' },
    date: { type: String, required: true },
    time: { type: String, required: true },
    businessName: { type: String, required: true, trim: true },
    phone: { type: String, default: '', trim: true },
    address: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    area: { type: String, default: '', trim: true },
    instructions: { type: String, default: '', maxlength: 600 },
    amount: { type: Number, required: true, min: 0 },
    basePrice: { type: Number, required: true, min: 0 },
    platformFee: { type: Number, required: true, min: 0 },
    // New pricing snapshot (no defaults on purpose so legacy bookings remain
    // distinguishable and keep their original settlement rules).
    creatorEarning: { type: Number, min: 0 },
    feeRate: { type: Number, min: 0, max: 1 },
    pricingVersion: { type: Number },
    status: {
      type: String,
      enum: ['upcoming', 'completed', 'cancelled'],
      default: 'upcoming',
      index: true,
    },
    paymentMethod: { type: String, enum: ['after', 'wallet', 'online'], default: 'after' },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'refund_pending', 'refund_failed', 'refunded'],
      default: 'pending',
    },
    paid: { type: Boolean, default: false },
    paidAt: { type: Date, default: null },
    paymentReference: { type: String, default: '' },
    cashCollected: { type: Boolean, default: false },
    refunded: { type: Boolean, default: false },
    requestStatus: {
      type: String,
      enum: ['pending', 'accepted', 'declined'],
      default: 'pending',
      index: true,
    },
    acceptedAt: { type: Date, default: null },
    declinedAt: { type: Date, default: null },
    declineReason: { type: String, default: '', maxlength: 300 },
    earningCredited: { type: Boolean, default: false },
    settledAt: { type: Date, default: null },
    completedReel: { type: String, default: '' },
    completionOtp: { type: String, default: '' },
    cancelledAt: { type: Date, default: null },
    cancellationReason: { type: String, default: '' },
    completedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret.code;
        delete ret.code;
        delete ret.__v;
        return ret;
      },
    },
  },
);

bookingSchema.index({ user: 1, status: 1, date: 1 });
bookingSchema.index({ influencer: 1, date: 1, time: 1, status: 1 });
bookingSchema.index({ influencer: 1, requestStatus: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('Booking', bookingSchema);
