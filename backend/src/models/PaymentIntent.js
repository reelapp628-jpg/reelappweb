/**
 * Server-owned Razorpay order and reconciliation state for customer payments.
 */
const mongoose = require('mongoose');

const paymentIntentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    purpose: { type: String, enum: ['wallet_topup', 'booking_payment'], required: true },
    // Client-generated UUID used to return the same order after a network retry.
    requestKey: { type: String, required: true },
    amount: { type: Number, required: true, min: 1 },
    currency: { type: String, enum: ['INR'], default: 'INR' },
    method: { type: String, default: 'online' },
    bookingCode: { type: String, default: '', index: true },
    orderId: { type: String, required: true, unique: true },
    // Leave unset until Razorpay confirms a payment; empty strings still occupy
    // a sparse unique index and would block every later payment intent.
    paymentId: { type: String, default: undefined, unique: true, sparse: true },
    status: {
      type: String,
      enum: ['created', 'pending', 'authorized', 'captured', 'failed', 'refund_pending', 'refund_failed', 'refunded'],
      default: 'pending',
      index: true,
    },
    refundId: { type: String, default: '' },
    refundStatus: {
      type: String,
      enum: ['none', 'pending', 'processed', 'failed'],
      default: 'none',
    },
    refundReceipt: { type: String, default: '' },
    refundIdempotencyKey: { type: String, default: '' },
    providerStatus: { type: String, default: '' },
    failureReason: { type: String, default: '' },
  },
  { timestamps: true },
);

paymentIntentSchema.index({ user: 1, purpose: 1, requestKey: 1 }, { unique: true });
paymentIntentSchema.index({ purpose: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('PaymentIntent', paymentIntentSchema);
