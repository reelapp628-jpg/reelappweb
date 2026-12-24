/**
 * Durable creator withdrawal request and RazorpayX reconciliation state.
 */
const mongoose = require('mongoose');

const payoutRequestSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    requestKey: { type: String, required: true },
    providerIdempotencyKey: { type: String, required: true, unique: true },
    amount: { type: Number, required: true, min: 500 },
    upi: { type: String, required: true },
    beneficiaryName: { type: String, required: true },
    beneficiaryEmail: { type: String, required: true },
    beneficiaryPhone: { type: String, default: '' },
    contactId: { type: String, default: '' },
    fundAccountId: { type: String, default: '' },
    referenceId: { type: String, required: true, unique: true },
    transaction: { type: mongoose.Schema.Types.ObjectId, ref: 'Transaction', default: null },
    // Omit until RazorpayX returns an ID so the sparse unique index stays sparse.
    payoutId: { type: String, default: undefined, unique: true, sparse: true },
    status: {
      type: String,
      enum: ['pending', 'queued', 'processing', 'processed', 'failed', 'reversed'],
      default: 'pending',
      index: true,
    },
    utr: { type: String, default: '' },
    failureReason: { type: String, default: '' },
  },
  { timestamps: true },
);

payoutRequestSchema.index({ user: 1, requestKey: 1 }, { unique: true });

module.exports = mongoose.model('PayoutRequest', payoutRequestSchema);
