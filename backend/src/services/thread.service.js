/**
 * Chat thread helper: finds an existing thread or creates one with an auto greeting message.
 */
const Thread = require('../models/Thread');
const { timeLabel } = require('../utils/time');

function greeting(user, influencer) {
  return {
    sender: 'them',
    text: `Hi! Thanks for reaching out. I would love to know more about ${
      user.businessName || 'your business'
    } and can share ideas for the shoot.`,
    timeLabel: timeLabel(),
    createdAt: new Date(),
  };
}

async function ensureThread(user, influencer) {
  let thread = await Thread.findOne({ user: user._id, influencer: influencer._id });
  if (thread) {
    return { thread, created: false };
  }

  thread = await Thread.create({
    user: user._id,
    influencer: influencer._id,
    online: influencer.online,
    unread: 0,
    lastMessageAt: new Date(),
    messages: [greeting(user, influencer)],
  });

  return { thread, created: true };
}

module.exports = { ensureThread };
