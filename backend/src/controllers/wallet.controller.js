/**
 * Wallet endpoints: balance, summary and top-ups.
 */
const Transaction = require('../models/Transaction');
const Booking = require('../models/Booking');
const asyncHandler = require('../utils/asyncHandler');
const { getPagination, buildMeta } = require('../utils/pagination');
const { toTransaction } = require('../utils/serializers');
const ApiError = require('../utils/ApiError');

const getWallet = asyncHandler(async (req, res) => {
  const { type, page, limit } = req.query;
  const { skip } = getPagination({ page, limit }, { limit: 50, maxLimit: 100 });
  const filter = { user: req.user._id };
  if (type && type !== 'all') filter.type = type;

  const [total, transactions, summaryRows, upcomingRows] = await Promise.all([
    Transaction.countDocuments(filter),
    Transaction.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Transaction.aggregate([
      { $match: { user: req.user._id, walletAffected: { $ne: false } } },
      { $group: { _id: '$type', total: { $sum: '$amount' } } },
    ]),
    // Only unpaid upcoming bookings (pay-after) are still payable.
    Booking.aggregate([
      {
        $match: {
          user: req.user._id,
          status: 'upcoming',
          $or: [{ paymentStatus: 'pending' }, { paymentStatus: { $exists: false } }],
        },
      },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
  ]);

  const summary = { added: 0, spent: 0 };
  for (const row of summaryRows) {
    if (row._id === 'credit') summary.added = row.total;
    if (row._id === 'debit') summary.spent = row.total;
  }

  res.json({
    success: true,
    data: {
      balance: req.user.walletBalance,
      upcomingTotal: upcomingRows[0] ? upcomingRows[0].total : 0,
      summary,
      transactions: transactions.map(toTransaction),
    },
    meta: buildMeta(total, page, limit),
  });
});

const topUpWallet = asyncHandler(async () => {
  throw new ApiError(410, 'Top-ups now require verified Razorpay Checkout.');
});

module.exports = { getWallet, topUpWallet };
