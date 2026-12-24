/**
 * Notification endpoints: list, unread count and mark-as-read.
 */
const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getPagination, buildMeta } = require('../utils/pagination');
const { toNotification } = require('../utils/serializers');

const listNotifications = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, { limit: 30, maxLimit: 100 });
  const filter = { user: req.user._id };
  if (req.query.unreadOnly === 'true') filter.read = false;

  const [total, unreadCount, notifications] = await Promise.all([
    Notification.countDocuments(filter),
    Notification.countDocuments({ user: req.user._id, read: false }),
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
  ]);

  res.json({
    success: true,
    data: notifications.map(toNotification),
    meta: { ...buildMeta(total, page, limit), unreadCount },
  });
});

const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { read: true },
    { new: true },
  );
  if (!notification) throw new ApiError(404, 'Notification not found.');

  res.json({ success: true, data: toNotification(notification) });
});

const markAllNotificationsRead = asyncHandler(async (req, res) => {
  const result = await Notification.updateMany(
    { user: req.user._id, read: false },
    { read: true },
  );

  res.json({
    success: true,
    message: 'All notifications marked as read',
    data: { updated: result.modifiedCount, unreadCount: 0 },
  });
});

const deleteNotification = asyncHandler(async (req, res) => {
  const removed = await Notification.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });
  if (!removed) throw new ApiError(404, 'Notification not found.');

  res.json({ success: true, message: 'Notification deleted' });
});

module.exports = {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
};
