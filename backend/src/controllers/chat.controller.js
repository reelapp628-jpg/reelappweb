/**
 * Business-side chat endpoints: list threads, open a thread, send a message and mark it read.
 */
const Thread = require('../models/Thread');
const Influencer = require('../models/Influencer');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { timeLabel } = require('../utils/time');
const { toThread, toMessage } = require('../utils/serializers');
const { ensureThread } = require('../services/thread.service');
const { notifyCreator } = require('../services/notify.service');

async function influencerMapFor(threads) {
  const ids = [...new Set(threads.map((thread) => String(thread.influencer)))];
  const influencers = await Influencer.find({ _id: { $in: ids } });
  return new Map(influencers.map((item) => [String(item._id), item]));
}

const listThreads = asyncHandler(async (req, res) => {
  const threads = await Thread.find({ user: req.user._id }).sort({ lastMessageAt: -1 });
  const influencerMap = await influencerMapFor(threads);

  res.json({
    success: true,
    data: threads.map((thread) => toThread(thread, influencerMap.get(String(thread.influencer)))),
  });
});

const getThread = asyncHandler(async (req, res) => {
  const thread = await Thread.findOne({ _id: req.params.id, user: req.user._id });
  if (!thread) throw new ApiError(404, 'Conversation not found.');

  const influencer = await Influencer.findById(thread.influencer);
  res.json({ success: true, data: toThread(thread, influencer) });
});

const startThread = asyncHandler(async (req, res) => {
  const influencer = await Influencer.findById(req.body.influencerId);
  if (!influencer) throw new ApiError(404, 'Creator not found.');

  const { thread, created } = await ensureThread(req.user, influencer);
  res.status(created ? 201 : 200).json({
    success: true,
    data: toThread(thread, influencer),
  });
});

const sendMessage = asyncHandler(async (req, res) => {
  const thread = await Thread.findOne({ _id: req.params.id, user: req.user._id });
  if (!thread) throw new ApiError(404, 'Conversation not found.');

  thread.messages.push({
    sender: 'me',
    text: req.body.text,
    timeLabel: timeLabel(),
    createdAt: new Date(),
  });
  thread.lastMessageAt = new Date();
  thread.unread = 0;
  thread.creatorUnread = (thread.creatorUnread || 0) + 1;
  await thread.save();

  const influencer = await Influencer.findById(thread.influencer);
  await notifyCreator(thread.influencer, {
    type: 'message',
    title: `New message from ${req.user.businessName || req.user.name}`,
    message: req.body.text.slice(0, 120),
    route: `/chat/${thread._id}`,
  });

  res.status(201).json({
    success: true,
    data: {
      message: toMessage(thread.messages[thread.messages.length - 1]),
      thread: toThread(thread, influencer),
    },
  });
});

const markThreadRead = asyncHandler(async (req, res) => {
  const thread = await Thread.findOne({ _id: req.params.id, user: req.user._id });
  if (!thread) throw new ApiError(404, 'Conversation not found.');

  thread.unread = 0;
  await thread.save();

  const influencer = await Influencer.findById(thread.influencer);
  res.json({ success: true, data: toThread(thread, influencer) });
});

module.exports = { listThreads, getThread, startThread, sendMessage, markThreadRead };
