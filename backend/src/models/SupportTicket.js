/**
 * Mongoose model for support tickets raised from Help.
 */
const mongoose = require('mongoose');

const supportTicketSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    subject: { type: String, required: true, trim: true, maxlength: 140 },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    category: {
      type: String,
      enum: ['booking', 'payment', 'content', 'account', 'other'],
      default: 'other',
    },
    status: { type: String, enum: ['open', 'in_progress', 'resolved'], default: 'open' },
    reference: { type: String, default: '' },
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

module.exports = mongoose.model('SupportTicket', supportTicketSchema);
