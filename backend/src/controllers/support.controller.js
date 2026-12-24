/**
 * Support endpoints: FAQ list and support ticket creation.
 */
const SupportTicket = require('../models/SupportTicket');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { FAQ_GROUPS, CREATOR_FAQ_GROUPS, CONTACT_OPTIONS } = require('../data/faqs');
const { toTicket } = require('../utils/serializers');

const getSupportContent = asyncHandler(async (req, res) => {
  const creator = req.query.audience === 'creator';
  res.json({
    success: true,
    data: {
      faqGroups: creator ? CREATOR_FAQ_GROUPS : FAQ_GROUPS,
      contactOptions: CONTACT_OPTIONS,
      supportEmail: 'support@creatorbook.in',
      supportPhone: '+91 98765 43210',
    },
  });
});

const createTicket = asyncHandler(async (req, res) => {
  const ticket = await SupportTicket.create({
    user: req.user._id,
    subject: req.body.subject,
    message: req.body.message,
    category: req.body.category,
    reference: req.body.reference,
  });

  res.status(201).json({
    success: true,
    message: 'Support ticket created',
    data: toTicket(ticket),
  });
});

const listTickets = asyncHandler(async (req, res) => {
  const tickets = await SupportTicket.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ success: true, data: tickets.map(toTicket) });
});

const getTicket = asyncHandler(async (req, res) => {
  const ticket = await SupportTicket.findOne({ _id: req.params.id, user: req.user._id });
  if (!ticket) throw new ApiError(404, 'Support ticket not found.');

  res.json({ success: true, data: toTicket(ticket) });
});

module.exports = { getSupportContent, createTicket, listTickets, getTicket };
