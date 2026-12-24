/**
 * Mongoose model for wallet / earnings ledger transactions.
 */
const mongoose = require('mongoose');

const TRANSACTION_KINDS = [
  'topup',
  'booking_payment',
  'booking_refund',
  'booking_payout',
  'platform_fee',
  'withdrawal',
  'withdrawal_reversal',
];

const transactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    subtitle: { type: String, default: '' },
    amount: { type: Number, required: true, min: 0 },
    type: { type: String, enum: ['credit', 'debit'], required: true, index: true },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed', 'refunded'],
      default: 'completed',
    },
    method: { type: String, default: '' },
    reference: { type: String, default: '' },
    // False for external gateway payments/refunds (e.g. online booking) that
    // are recorded for history but do not change the in-app wallet balance.
    walletAffected: { type: Boolean, default: true },
    kind: {
      type: String,
      enum: ['', ...TRANSACTION_KINDS],
      default: '',
      index: true,
    },
    // Deterministic idempotency key for new ledger entries, e.g.
    // `booking:CB...:platform_fee`. Legacy rows have no key.
    key: { type: String, unique: true, sparse: true },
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

transactionSchema.index({ user: 1, createdAt: -1 });
transactionSchema.index({ user: 1, walletAffected: 1 });

module.exports = mongoose.model('Transaction', transactionSchema);
module.exports.TRANSACTION_KINDS = TRANSACTION_KINDS;
