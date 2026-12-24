/**
 * Creator endpoints: signup, profile read/update (with Cloudinary cleanup of removed media),
 * availability, dashboard, counts, booking requests, earnings/withdrawals and creator chat.
 */
const User = require('../models/User');
const Influencer = require('../models/Influencer');
const Booking = require('../models/Booking');
const Thread = require('../models/Thread');
const Transaction = require('../models/Transaction');
const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { signToken } = require('../middleware/auth');
const { getPagination, buildMeta } = require('../utils/pagination');
const { toUser, toInfluencer, toCreatorBooking, toCreatorThread, toCreatorMessage, toTransaction } = require('../utils/serializers');
const { generateOtp } = require('../utils/otp');
const { timeLabel, toIsoDate, timeRank } = require('../utils/time');
const { uniqueSlug } = require('../utils/slug');
const { notifyBusiness } = require('../services/notify.service');
const { deleteCloudinaryUrls } = require('../services/cloudinary.service');
const {
  withAtomicTransaction,
  withSession,
  applyLedgerEntry,
  refundBookingPayment,
  settleBookingOnCompletion,
} = require('../services/wallet.service');
const logger = require('../utils/logger');
const { PLATFORM_FEE_PERCENT, formatFeePercent } = require('../utils/pricing');
const { isPayoutConfigured, assertPayoutConfigured } = require('../services/razorpay.service');
const { getOrReservePayout, submitPayout } = require('../services/payout.service');
const { processBookingRefund } = require('../services/payment.service');

const MIN_WITHDRAWAL = 500;

// Net creator earning expression used in earnings/dashboard aggregates.
// Legacy bookings keep their original full payout (basePrice); new bookings
// use the stored 90% creatorEarning snapshot.
const NET_EARNING_EXPR = {
  $cond: [
    { $eq: ['$pricingVersion', 2] },
    {
      $ifNull: [
        '$creatorEarning',
        { $subtract: ['$basePrice', { $ifNull: ['$platformFee', 0] }] },
      ],
    },
    '$basePrice',
  ],
};

function normalizeHandle(value) {
  let handle = String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '');

  if (!handle.startsWith('@')) handle = `@${handle}`;
  if (!/^@[a-z0-9._]{2,40}$/.test(handle)) {
    throw new ApiError(422, 'Handle can only contain letters, numbers, dots and underscores.');
  }
  return handle;
}

// New creators start without photos; the apps render their own avatar/cover
// placeholders until the creator uploads real media to Cloudinary.
function defaultImages() {
  return { image: '', cover: '' };
}

async function businessMapFor(bookings) {
  const ids = [...new Set(bookings.map((item) => String(item.user)))];
  const users = await User.find({ _id: { $in: ids } });
  return new Map(users.map((item) => [String(item._id), item]));
}

function sortAccepted(bookings) {
  return bookings.sort((a, b) => {
    if (a.date === b.date) return timeRank(a.time) - timeRank(b.time);
    return a.date < b.date ? -1 : 1;
  });
}

const signup = asyncHandler(async (req, res) => {
  const body = req.body;

  const existing = await User.findOne({ email: body.email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const handle = normalizeHandle(body.handle);
  const handleTaken = await Influencer.findOne({ handle });
  if (handleTaken) {
    throw new ApiError(409, 'This Instagram handle is already registered.');
  }

  const id = await uniqueSlug(Influencer, handle.slice(1), 'creator');
  const images = defaultImages(body.gender);

  let influencer;
  try {
    influencer = await Influencer.create({
      _id: id,
      name: body.name,
      handle,
      gender: body.gender,
      state: body.state,
      city: body.city,
      area: '',
      categoryIds: body.categoryIds,
      followers: body.followersCount.toLocaleString('en-IN'),
      followersCount: body.followersCount,
      avgViews: body.avgViews.toLocaleString('en-IN'),
      avgViewsCount: body.avgViews,
      engagement: '—',
      rating: 0,
      reviews: 0,
      price: body.price,
      verified: false,
      active: false,
      image: images.image,
      cover: images.cover,
      about:
        body.about ||
        `I create short-form content for local businesses in ${body.city}. Let's tell your story together.`,
      languages: ['Hindi', 'English'],
      responseTime: 'Under 2 hours',
      completedProjects: 0,
      portfolio: [],
      online: true,
      popularity: 30,
    });
  } catch (error) {
    if (error?.code === 11000 && (error?.keyPattern?.handle || error?.keyPattern?._id)) {
      throw new ApiError(409, 'This Instagram handle is already registered.');
    }
    throw error;
  }

  const user = new User({
    name: body.name,
    email: body.email,
    phone: body.phone,
    state: body.state,
    city: body.city,
    area: '',
    avatar: images.image,
    role: 'creator',
    influencer: influencer._id,
  });
  try {
    await user.setPassword(body.password);
    await user.save();
  } catch (error) {
    await Influencer.deleteOne({ _id: influencer._id }).catch((cleanupError) => {
      logger.error(`Could not clean up creator profile ${influencer._id}: ${cleanupError.message}`);
    });
    if (error?.code === 11000 && error?.keyPattern?.email) {
      throw new ApiError(409, 'An account with this email already exists.');
    }
    if (error?.code === 11000 && error?.keyPattern?.handle) {
      throw new ApiError(409, 'This Instagram handle is already registered.');
    }
    throw error;
  }

  await Notification.create({
    user: user._id,
    type: 'system',
    title: 'Welcome to CreatorBook Studio',
    message: 'Your creator profile is created and is under review. It will become visible to customers once activated (usually within 24 hours).',
    route: '/profile',
  }).catch((error) => {
    logger.warn(`Could not create welcome notification for creator ${influencer._id}: ${error.message}`);
  });

  res.status(201).json({
    success: true,
    message: 'Creator account created',
    data: {
      token: signToken(user),
      user: toUser(user),
      profile: toInfluencer(influencer),
    },
  });
});

const getProfile = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: {
      profile: toInfluencer(req.influencer),
      user: toUser(req.user),
    },
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const body = req.body;
  const previousAssets = [
    req.influencer.image,
    req.influencer.cover,
    ...(req.influencer.portfolio || []),
  ];

  if (body.handle !== undefined) {
    const handle = normalizeHandle(body.handle);
    const taken = await Influencer.findOne({ handle, _id: { $ne: req.influencer._id } });
    if (taken) throw new ApiError(409, 'This Instagram handle is already registered.');
    req.influencer.handle = handle;
  }

  const fields = [
    'name',
    'state',
    'city',
    'categoryIds',
    'price',
    'gender',
    'about',
    'languages',
    'image',
    'cover',
    'portfolio',
    'online',
    'responseTime',
  ];

  for (const field of fields) {
    if (body[field] !== undefined) req.influencer[field] = body[field];
  }
  if (body.name !== undefined) req.user.name = body.name;
  if (body.state !== undefined) req.user.state = body.state;
  if (body.city !== undefined) req.user.city = body.city;
  if (body.payoutUpi !== undefined) req.user.payoutUpi = body.payoutUpi;

  await Promise.all([req.influencer.save(), req.user.save()]);

  const currentAssets = new Set([
    req.influencer.image,
    req.influencer.cover,
    ...(req.influencer.portfolio || []),
  ]);
  const removedAssets = previousAssets.filter((url) => url && !currentAssets.has(url));
  if (removedAssets.length > 0) {
    await deleteCloudinaryUrls(removedAssets);
  }

  res.json({
    success: true,
    message: 'Profile updated',
    data: {
      profile: toInfluencer(req.influencer),
      user: toUser(req.user),
    },
  });
});

const setAvailability = asyncHandler(async (req, res) => {
  req.influencer.online = req.body.online;
  await req.influencer.save();

  res.json({
    success: true,
    message: req.influencer.online ? 'You are accepting requests' : 'Requests paused',
    data: { online: req.influencer.online, profile: toInfluencer(req.influencer) },
  });
});

const getDashboard = asyncHandler(async (req, res) => {
  const today = toIsoDate();
  const influencerId = req.influencer._id;
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const [pendingRequests, pendingCount, acceptedUpcoming, completedCount, nextShoot, monthRows, unreadRows, recentTransactions] =
    await Promise.all([
      Booking.find({
        influencer: influencerId,
        requestStatus: 'pending',
        status: 'upcoming',
        date: { $gte: today },
        $or: [{ paymentMethod: { $ne: 'online' } }, { paid: true }],
      })
        .sort({ createdAt: -1 })
        .limit(3),
      Booking.countDocuments({
        influencer: influencerId,
        requestStatus: 'pending',
        status: 'upcoming',
        date: { $gte: today },
        $or: [{ paymentMethod: { $ne: 'online' } }, { paid: true }],
      }),
      Booking.countDocuments({
        influencer: influencerId,
        requestStatus: 'accepted',
        status: 'upcoming',
        date: { $gte: today },
      }),
      Booking.countDocuments({ influencer: influencerId, status: 'completed' }),
      Booking.findOne({
        influencer: influencerId,
        requestStatus: 'accepted',
        status: 'upcoming',
        date: { $gte: today },
      })
        .sort({ date: 1 })
        .limit(1),
      Booking.aggregate([
        {
          $match: {
            influencer: influencerId,
            status: 'completed',
            completedAt: { $gte: monthStart },
          },
        },
        { $group: { _id: null, total: { $sum: NET_EARNING_EXPR } } },
      ]),
      Thread.aggregate([
        { $match: { influencer: influencerId } },
        { $group: { _id: null, total: { $sum: '$creatorUnread' } } },
      ]),
      Transaction.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(3),
    ]);

  const map = await businessMapFor([...pendingRequests, ...(nextShoot ? [nextShoot] : [])]);

  res.json({
    success: true,
    data: {
      profile: toInfluencer(req.influencer),
      user: toUser(req.user),
      stats: {
        pendingRequests: pendingCount,
        acceptedUpcoming,
        completed: completedCount,
        thisMonth: monthRows[0] ? monthRows[0].total : 0,
        earnings: req.user.walletBalance,
        unreadMessages: unreadRows[0] ? unreadRows[0].total : 0,
        rating: req.influencer.rating,
        reviews: req.influencer.reviews,
      },
      nextShoot: nextShoot
        ? toCreatorBooking(nextShoot, req.influencer, map.get(String(nextShoot.user)))
        : null,
      pendingRequests: pendingRequests.map((booking) =>
        toCreatorBooking(booking, req.influencer, map.get(String(booking.user))),
      ),
      recentTransactions: recentTransactions.map(toTransaction),
    },
  });
});

const listRequests = asyncHandler(async (req, res) => {
  const { status, page, limit } = req.query;
  const { skip } = getPagination({ page, limit }, { limit: 20, maxLimit: 50 });
  const today = toIsoDate();

  const filter = { influencer: req.influencer._id };
  let sort = { createdAt: -1 };

  if (status === 'pending') {
    filter.requestStatus = 'pending';
    filter.status = 'upcoming';
    filter.date = { $gte: today };
    filter.$or = [{ paymentMethod: { $ne: 'online' } }, { paid: true }];
  } else if (status === 'accepted') {
    filter.requestStatus = 'accepted';
    filter.status = 'upcoming';
    filter.date = { $gte: today };
    sort = { date: 1 };
  } else if (status === 'history') {
    filter.$or = [{ status: 'completed' }, { status: 'cancelled' }];
    sort = { updatedAt: -1 };
  }

  const [total, bookings] = await Promise.all([
    Booking.countDocuments(filter),
    Booking.find(filter).sort(sort).skip(skip).limit(limit),
  ]);

  if (status === 'accepted') sortAccepted(bookings);

  const map = await businessMapFor(bookings);

  res.json({
    success: true,
    data: bookings.map((booking) =>
      toCreatorBooking(booking, req.influencer, map.get(String(booking.user))),
    ),
    meta: buildMeta(total, page, limit),
  });
});

const getRequest = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({
    code: req.params.id,
    influencer: req.influencer._id,
  });
  if (!booking) throw new ApiError(404, 'Request not found.');
  if (booking.paymentMethod === 'online' && !booking.paid) {
    throw new ApiError(404, 'Request not found.');
  }

  const business = await User.findById(booking.user);
  res.json({
    success: true,
    data: toCreatorBooking(booking, req.influencer, business),
  });
});

const acceptRequest = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({
    code: req.params.id,
    influencer: req.influencer._id,
  });
  if (!booking) throw new ApiError(404, 'Request not found.');
  if (booking.status !== 'upcoming') {
    throw new ApiError(400, 'Only upcoming requests can be accepted.');
  }
  if (booking.requestStatus === 'accepted') {
    throw new ApiError(400, 'This request is already accepted.');
  }
  if (booking.requestStatus === 'declined') {
    throw new ApiError(400, 'This request was already declined.');
  }
  if (booking.paymentMethod === 'online' && !booking.paid) {
    throw new ApiError(400, 'Wait for the customer payment to be confirmed before accepting this request.');
  }
  if (booking.date < toIsoDate()) {
    throw new ApiError(400, 'This shoot date has already passed.');
  }

  booking.requestStatus = 'accepted';
  booking.acceptedAt = new Date();
  booking.completionOtp = generateOtp();
  await booking.save();

  await notifyBusiness(booking.user, {
    type: 'booking',
    title: 'Booking confirmed',
    message: `${req.influencer.name} accepted your shoot on ${booking.date} at ${booking.time}. Open booking details to view your completion OTP.`,
    route: `/booking/${booking.code}`,
  });

  const business = await User.findById(booking.user);
  res.json({
    success: true,
    message: 'Request accepted',
    data: toCreatorBooking(booking, req.influencer, business),
  });
});

const declineRequest = asyncHandler(async (req, res) => {
  let booking;
  let refunded = false;
  let refundPending = false;
  let refundFailed = false;

  await withAtomicTransaction(async (session) => {
    booking = await withSession(
      Booking.findOne({ code: req.params.id, influencer: req.influencer._id }),
      session,
    );
    if (!booking) throw new ApiError(404, 'Request not found.');
    if (booking.status !== 'upcoming') {
      throw new ApiError(400, 'This request can no longer be declined.');
    }
    if (booking.requestStatus !== 'pending') {
      throw new ApiError(400, 'Only pending requests can be declined.');
    }
    if (booking.paymentMethod === 'online' && !booking.paid) {
      throw new ApiError(400, 'Unpaid online requests cannot be declined.');
    }

    const reason = req.body.reason || '';
    booking.requestStatus = 'declined';
    booking.status = 'cancelled';
    booking.cancelledAt = new Date();
    booking.declinedAt = new Date();
    booking.declineReason = reason;
    booking.cancellationReason = reason
      ? `Declined by creator: ${reason}`
      : 'Declined by creator';

    if (booking.paid && !booking.refunded) {
      const result = await refundBookingPayment({
        booking,
        customerId: booking.user,
        subtitle: `${req.influencer.name} · Shoot + Reel Post`,
        session,
      });
      refunded = result.refunded;
      refundPending = Boolean(result.pending);
    }

    await booking.save(session ? { session } : undefined);
  });

  if (refundPending) {
    const result = await processBookingRefund(booking);
    refunded = result.status === 'refunded';
    refundPending = result.status === 'refund_pending';
    refundFailed = result.status === 'refund_failed';
    booking = await Booking.findById(booking._id);
  }

  await notifyBusiness(booking.user, {
    type: 'booking',
    title: 'Booking declined',
    message: refunded
      ? `${req.influencer.name} could not take your shoot on ${booking.date}. Your payment has been refunded.`
      : refundPending
        ? `${req.influencer.name} could not take your shoot on ${booking.date}. Your online refund is processing.`
        : refundFailed
          ? `${req.influencer.name} could not take your shoot on ${booking.date}. The refund needs support review.`
          : `${req.influencer.name} could not take your shoot on ${booking.date}.`,
    route: `/booking/${booking.code}`,
  });

  const business = await User.findById(booking.user);
  res.json({
    success: true,
    message: refunded
      ? 'Request declined and payment refunded'
      : refundPending
        ? 'Request declined; online refund is processing'
        : refundFailed
          ? 'Request declined; refund needs support review'
          : 'Request declined',
    data: toCreatorBooking(booking, req.influencer, business),
  });
});

const completeBooking = asyncHandler(async (req, res) => {
  const preview = await Booking.findOne({
    code: req.params.id,
    influencer: req.influencer._id,
  });
  if (!preview) throw new ApiError(404, 'Booking not found.');
  if (!preview.completionOtp) {
    preview.completionOtp = generateOtp();
    await preview.save();
    throw new ApiError(
      400,
      'OTP is not ready yet. Ask the customer to refresh their booking and share the OTP.',
    );
  }

  let booking;
  let settlement;
  let influencer = req.influencer;

  await withAtomicTransaction(async (session) => {
    booking = await withSession(
      Booking.findOne({ code: req.params.id, influencer: req.influencer._id }),
      session,
    );
    if (!booking) throw new ApiError(404, 'Booking not found.');
    if (booking.status !== 'upcoming') {
      throw new ApiError(400, 'Only upcoming bookings can be completed.');
    }
    if (booking.requestStatus !== 'accepted') {
      throw new ApiError(400, 'Accept the request before completing the shoot.');
    }
    if (!booking.completionOtp) {
      throw new ApiError(
        400,
        'OTP is not ready yet. Ask the customer to refresh their booking and share the OTP.',
      );
    }
    if (String(req.body.otp || '').trim() !== booking.completionOtp) {
      throw new ApiError(400, 'Incorrect OTP. Ask the customer for the OTP shown in their app.');
    }
    if (booking.paymentMethod === 'after' && !req.body.cashCollected) {
      throw new ApiError(
        400,
        'Confirm that you received the full cash payment from the business before completing the shoot.',
      );
    }

    booking.status = 'completed';
    booking.completedAt = new Date();
    booking.completedReel = req.body.reelUrl || '';
    booking.completionOtp = '';

    settlement = await settleBookingOnCompletion({
      booking,
      creatorId: req.user._id,
      session,
    });

    if (!settlement.alreadySettled) {
      influencer = await withSession(Influencer.findById(req.influencer._id), session);
      if (influencer) {
        influencer.completedProjects = (influencer.completedProjects || 0) + 1;
        await influencer.save(session ? { session } : undefined);
      }
    }

    await booking.save(session ? { session } : undefined);
  });

  await notifyBusiness(booking.user, {
    type: 'booking',
    title: 'Shoot completed',
    message: `${req.influencer.name} marked your shoot as completed. The reel is on its way!`,
    route: `/booking/${booking.code}`,
  });

  const [business, freshUser] = await Promise.all([
    User.findById(booking.user),
    User.findById(req.user._id),
  ]);
  const balance =
    freshUser && Number.isFinite(freshUser.walletBalance)
      ? freshUser.walletBalance
      : settlement && Number.isFinite(settlement.creatorBalance)
        ? settlement.creatorBalance
        : req.user.walletBalance;

  let message = 'Shoot marked as completed';
  if (settlement && !settlement.alreadySettled) {
    const feePercentLabel = formatFeePercent(settlement.feePercent);
    if (settlement.method === 'after') {
      message =
        settlement.fee > 0
          ? `Shoot completed. ₹${settlement.fee} platform fee (${feePercentLabel}%) was deducted from your wallet for this cash booking.`
          : 'Shoot completed';
    } else if (settlement.net > 0) {
      message = `Shoot completed. ₹${settlement.net} was added to your wallet after the ${feePercentLabel}% platform fee.`;
    }
  }

  res.json({
    success: true,
    message,
    data: {
      booking: toCreatorBooking(booking, influencer, business),
      balance,
      settlement: {
        method: settlement ? settlement.method : booking.paymentMethod,
        gross: settlement ? settlement.gross : booking.basePrice,
        platformFee: settlement ? settlement.fee : 0,
        feePercent: settlement ? settlement.feePercent : 0,
        net: settlement ? settlement.net : booking.basePrice,
        alreadySettled: Boolean(settlement && settlement.alreadySettled),
      },
    },
  });
});

const getEarnings = asyncHandler(async (req, res) => {
  const { page, limit } = req.query;
  const { skip } = getPagination({ page, limit }, { limit: 30, maxLimit: 100 });
  const influencerId = req.influencer._id;

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const [totalRows, monthRows, pendingRows, transactions, total, feeRows] = await Promise.all([
    Booking.aggregate([
      { $match: { influencer: influencerId, status: 'completed', earningCredited: true } },
      { $group: { _id: null, total: { $sum: NET_EARNING_EXPR } } },
    ]),
    Booking.aggregate([
      {
        $match: {
          influencer: influencerId,
          status: 'completed',
          earningCredited: true,
          completedAt: { $gte: monthStart },
        },
      },
      { $group: { _id: null, total: { $sum: NET_EARNING_EXPR } } },
    ]),
    Booking.aggregate([
      {
        $match: {
          influencer: influencerId,
          status: 'upcoming',
          requestStatus: 'accepted',
        },
      },
      { $group: { _id: null, total: { $sum: NET_EARNING_EXPR } } },
    ]),
    Transaction.find({ user: req.user._id }).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Transaction.countDocuments({ user: req.user._id }),
    Transaction.aggregate([
      { $match: { user: req.user._id, kind: 'platform_fee', type: 'debit' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
  ]);

  const withdrawnRows = await Transaction.aggregate([
    {
      $match: {
        user: req.user._id,
        type: 'debit',
        status: { $in: ['pending', 'completed'] },
        $or: [{ kind: 'withdrawal' }, { kind: { $exists: false } }, { kind: '' }],
      },
    },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);

  res.json({
    success: true,
    data: {
      balance: req.user.walletBalance,
      payoutUpi: req.user.payoutUpi || '',
      payoutsEnabled: isPayoutConfigured(),
      summary: {
        totalEarned: totalRows[0] ? totalRows[0].total : 0,
        thisMonth: monthRows[0] ? monthRows[0].total : 0,
        withdrawn: withdrawnRows[0] ? withdrawnRows[0].total : 0,
        inProgress: pendingRows[0] ? pendingRows[0].total : 0,
        platformFees: feeRows[0] ? feeRows[0].total : 0,
        feePercent: PLATFORM_FEE_PERCENT,
      },
      transactions: transactions.map(toTransaction),
    },
    meta: buildMeta(total, page, limit),
  });
});

const withdrawEarnings = asyncHandler(async (req, res) => {
  const { amount, upi, requestKey } = req.body;
  assertPayoutConfigured();
  const payoutUpi = upi || req.user.payoutUpi;
  if (!payoutUpi) {
    throw new ApiError(400, 'Add a UPI ID to receive payouts.');
  }
  if (String(req.user.name || '').trim().length < 3) {
    throw new ApiError(400, 'Update your profile name before requesting a payout.');
  }

  const payout = await getOrReservePayout({
    user: req.user,
    amount,
    upi: payoutUpi,
    requestKey,
  });
  const submitted = await submitPayout(payout);
  const [freshUser, transaction] = await Promise.all([
    User.findById(req.user._id),
    Transaction.findById(submitted.transaction),
  ]);
  const message =
    submitted.status === 'processed'
      ? 'Withdrawal sent to your UPI ID'
      : submitted.status === 'failed' || submitted.status === 'reversed'
        ? 'Withdrawal failed and the reserved balance was returned'
        : 'Withdrawal requested. Transfer status is pending with RazorpayX.';

  res.status(201).json({
    success: true,
    message,
    data: {
      balance: freshUser ? freshUser.walletBalance : req.user.walletBalance,
      transaction: transaction ? toTransaction(transaction) : null,
      payout: {
        reference: submitted.referenceId,
        status: submitted.status,
        utr: submitted.utr || '',
      },
      minWithdrawal: MIN_WITHDRAWAL,
    },
  });
});

const listThreads = asyncHandler(async (req, res) => {
  const threads = await Thread.find({ influencer: req.influencer._id }).sort({ lastMessageAt: -1 });
  const users = await User.find({ _id: { $in: threads.map((thread) => thread.user) } });
  const map = new Map(users.map((user) => [String(user._id), user]));

  res.json({
    success: true,
    data: threads.map((thread) =>
      toCreatorThread(thread, req.influencer, map.get(String(thread.user))),
    ),
  });
});

const getThread = asyncHandler(async (req, res) => {
  const thread = await Thread.findOne({
    _id: req.params.id,
    influencer: req.influencer._id,
  });
  if (!thread) throw new ApiError(404, 'Conversation not found.');

  const business = await User.findById(thread.user);
  res.json({
    success: true,
    data: toCreatorThread(thread, req.influencer, business),
  });
});

const sendMessage = asyncHandler(async (req, res) => {
  const thread = await Thread.findOne({
    _id: req.params.id,
    influencer: req.influencer._id,
  });
  if (!thread) throw new ApiError(404, 'Conversation not found.');

  thread.messages.push({
    sender: 'them',
    text: req.body.text,
    timeLabel: timeLabel(),
    createdAt: new Date(),
  });
  thread.lastMessageAt = new Date();
  thread.creatorUnread = 0;
  thread.unread = (thread.unread || 0) + 1;
  await thread.save();

  await notifyBusiness(thread.user, {
    type: 'message',
    title: `New message from ${req.influencer.name}`,
    message: req.body.text.slice(0, 120),
    route: `/chat/${thread._id}`,
  });

  const business = await User.findById(thread.user);
  res.status(201).json({
    success: true,
    data: {
      message: toCreatorMessage(thread.messages[thread.messages.length - 1]),
      thread: toCreatorThread(thread, req.influencer, business),
    },
  });
});

const markThreadRead = asyncHandler(async (req, res) => {
  const thread = await Thread.findOne({
    _id: req.params.id,
    influencer: req.influencer._id,
  });
  if (!thread) throw new ApiError(404, 'Conversation not found.');

  thread.creatorUnread = 0;
  await thread.save();

  const business = await User.findById(thread.user);
  res.json({
    success: true,
    data: toCreatorThread(thread, req.influencer, business),
  });
});

const getCounts = asyncHandler(async (req, res) => {
  const today = toIsoDate();
  const [pendingRequests, unreadRows, unreadNotifications] = await Promise.all([
    Booking.countDocuments({
      influencer: req.influencer._id,
      requestStatus: 'pending',
      status: 'upcoming',
      date: { $gte: today },
      $or: [{ paymentMethod: { $ne: 'online' } }, { paid: true }],
    }),
    Thread.aggregate([
      { $match: { influencer: req.influencer._id } },
      { $group: { _id: null, total: { $sum: '$creatorUnread' } } },
    ]),
    Notification.countDocuments({ user: req.user._id, read: false }),
  ]);

  res.json({
    success: true,
    data: {
      pendingRequests,
      unreadMessages: unreadRows[0] ? unreadRows[0].total : 0,
      unreadNotifications,
    },
  });
});

module.exports = {
  signup,
  getProfile,
  updateProfile,
  setAvailability,
  getDashboard,
  getCounts,
  listRequests,
  getRequest,
  acceptRequest,
  declineRequest,
  completeBooking,
  getEarnings,
  withdrawEarnings,
  listThreads,
  getThread,
  sendMessage,
  markThreadRead,
};
