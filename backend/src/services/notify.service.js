/**
 * Notification helpers: create notifications for users, creators and businesses
 * (best-effort — failures are logged and never break the main request).
 */
const Notification = require('../models/Notification');
const User = require('../models/User');

async function notifyUser(userId, payload) {
  if (!userId) return null;
  try {
    return await Notification.create({
      user: userId,
      type: payload.type || 'system',
      title: payload.title,
      message: payload.message,
      route: payload.route || '',
    });
  } catch (error) {
    console.error('Notification failed:', error.message);
    return null;
  }
}

async function notifyCreator(influencerId, payload) {
  if (!influencerId) return null;
  try {
    const creator = await User.findOne({ influencer: String(influencerId), role: 'creator' });
    if (!creator) return null;
    return await notifyUser(creator._id, payload);
  } catch (error) {
    console.error('Creator notification failed:', error.message);
    return null;
  }
}

async function notifyBusiness(userId, payload) {
  return notifyUser(userId, payload);
}

module.exports = { notifyUser, notifyCreator, notifyBusiness };
