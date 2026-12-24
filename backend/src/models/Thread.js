/**
 * Mongoose model for a chat thread between a business user and a creator.
 */
const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    sender: { type: String, enum: ['me', 'them'], required: true },
    text: { type: String, required: true, trim: true, maxlength: 2000 },
    timeLabel: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

const threadSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    influencer: { type: String, ref: 'Influencer', required: true, index: true },
    online: { type: Boolean, default: true },
    unread: { type: Number, default: 0, min: 0 },
    creatorUnread: { type: Number, default: 0, min: 0 },
    lastMessageAt: { type: Date, default: Date.now },
    messages: [messageSchema],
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

threadSchema.index({ user: 1, influencer: 1 }, { unique: true });

threadSchema.virtual('lastMessage').get(function lastMessage() {
  const message = this.messages[this.messages.length - 1];
  return message ? message.text : '';
});

module.exports = mongoose.model('Thread', threadSchema);
