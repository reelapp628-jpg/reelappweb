/**
 * Booking endpoints: create, list, detail, cancel, reschedule, available slots and pricing previews.
 */
const Booking = require('../models/Booking');
const Influencer = require('../models/Influencer');
const Review = require('../models/Review');
const Notification = require('../models/Notification');
const PaymentIntent = require('../models/PaymentIntent');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { createBookingCode } = require('../utils/bookingCode');
const { findPromotion, PROMOTIONS } = require('../data/catalog');
const { getPricing } = require('../utils/pricing');
const { toIsoDate, timeRank, minutesNow } = require('../utils/time');
const { getPagination, buildMeta } = require('../utils/pagination');
const { toBooking } = require('../utils/serializers');
const { generateOtp } = require('../utils/otp');
const logger = require('../utils/logger');
const { ensureThread } = require('../services/thread.service');
const { notifyCreator } = require('../services/notify.service');
const {
  withAtomicTransaction,
  withSession,
  applyLedgerEntry,
  refundBookingPayment,
} = require('../services/wallet.service');
const {
  checkoutData,
  createPaymentIntent,
  verifyAndCapturePayment,
  processBookingRefund,
} = require('../services/payment.service');

async function loadInfluencerMap(bookings) {
  const ids = [...new Set(bookings.map((item) => String(item.influencer)))];
  const influencers = await Influencer.find({ _id: { $in: ids } });
  return new Map(influencers.map((item) => [String(item._id), item]));
}

// Old accepted bookings may not have an OTP yet; create one lazily so the
// customer can always see it after the request is accepted.
async function ensureAcceptedOtp(booking) {
  if (
    booking.requestStatus === 'accepted' &&
    booking.status === 'upcoming' &&
    !/^\d{4}$/.test(booking.completionOtp || '')
  ) {
    booking.completionOtp = generateOtp();
    await booking.save();
  }
  return booking;
}

const createBooking = asyncHandler(async (req, res) => {
  const body = req.body;

  if (body.date < toIsoDate()) {
    throw new ApiError(400, 'Choose today or a future date for the shoot.');
  }

  if (body.date === toIsoDate() && timeRank(body.time) <= minutesNow()) {
    throw new ApiError(400, 'That time slot has already passed. Choose a later slot.');
  }

  const influencer = await Influencer.findById(body.influencerId);
  const promotion = findPromotion(body.promotionId);

  if (!influencer) throw new ApiError(404, 'Creator not found.');
  if (!influencer.active || !influencer.online) {
    throw new ApiError(400, 'This creator is not accepting bookings right now.');
  }
  if (!promotion) throw new ApiError(404, 'Promotion package not found.');

  const pricing = getPricing(influencer, promotion);
  const method = body.paymentMethod || 'after';

  if (method === 'wallet' && req.user.walletBalance < pricing.total) {
    throw new ApiError(
      400,
      'Not enough wallet balance. Add money or choose “Pay after the shoot” / online payment.',
    );
  }

  if (method === 'online') {
    const existingIntent = await PaymentIntent.findOne({
      user: req.user._id,
      purpose: 'booking_payment',
      requestKey: body.requestKey,
    });
    if (existingIntent) {
      const existingBooking = await Booking.findOne({
        code: existingIntent.bookingCode,
        user: req.user._id,
      });
      const sameBookingDetails =
        existingBooking &&
        String(existingBooking.influencer) === String(influencer._id) &&
        existingBooking.promotionId === promotion._id &&
        existingBooking.date === body.date &&
        existingBooking.time === body.time &&
        existingBooking.businessName === body.businessName &&
        existingBooking.phone === body.phone &&
        existingBooking.address === body.address &&
        existingBooking.city === body.city &&
        existingBooking.area === (body.area || '') &&
        existingBooking.instructions === (body.instructions || '');
      if (!sameBookingDetails || existingIntent.amount !== pricing.total) {
        throw new ApiError(409, 'This payment request is no longer available. Start a new booking.');
      }
      const existingCreator = await Influencer.findById(existingBooking.influencer);
      return res.json({
        success: true,
        message: existingIntent.status === 'captured' ? 'Payment already confirmed' : 'Continue payment',
        data: {
          booking: toBooking(existingBooking, existingCreator),
          payment:
            existingIntent.status === 'captured' ? null : checkoutData(existingIntent),
        },
      });
    }
  }

  const duplicate = await Booking.findOne({
    user: req.user._id,
    influencer: influencer._id,
    date: body.date,
    time: body.time,
    status: 'upcoming',
  });
  if (duplicate) {
    throw new ApiError(409, 'You already have a booking with this creator at that time.');
  }

  const code = await createBookingCode();
  const paidUpfront = method === 'wallet';
  const paymentReference = paidUpfront ? `WLT-${code}` : '';
  let booking;
  let paymentIntent = null;

  if (method === 'online') {
    paymentIntent = await createPaymentIntent({
      userId: req.user._id,
      purpose: 'booking_payment',
      requestKey: body.requestKey,
      amount: pricing.total,
      method: 'online',
      bookingCode: code,
    });
  }

  await withAtomicTransaction(async (session) => {
    const options = session ? { session } : {};
    const [created] = await Booking.create(
      [
        {
          code,
          user: req.user._id,
          influencer: influencer._id,
          promotionId: promotion._id,
          date: body.date,
          time: body.time,
          businessName: body.businessName,
          phone: body.phone,
          address: body.address,
          city: body.city,
          area: body.area || '',
          instructions: body.instructions || '',
          amount: pricing.total,
          basePrice: pricing.base,
          platformFee: pricing.fee,
          creatorEarning: pricing.creatorEarning,
          feeRate: pricing.feeRate,
          pricingVersion: 2,
          status: 'upcoming',
          requestStatus: 'pending',
          paymentMethod: method,
          paymentStatus: paidUpfront ? 'paid' : 'pending',
          paid: paidUpfront,
          paidAt: paidUpfront ? new Date() : null,
          paymentReference,
        },
      ],
      options,
    );
    booking = created;

    try {
      if (method === 'wallet') {
        await applyLedgerEntry({
          userId: req.user._id,
          delta: -pricing.total,
          key: `booking:${code}:payment`,
          title: 'Booking payment',
          subtitle: `${influencer.name} · ${promotion.name}`,
          kind: 'booking_payment',
          method: 'wallet',
          reference: code,
          allowNegative: false,
          insufficientMessage:
            'Not enough wallet balance. Add money or choose “Pay after the shoot” / online payment.',
          session,
        });
      }
    } catch (error) {
      // Standalone MongoDB (no multi-document transaction) fallback: avoid
      // leaving an orphan unpaid booking if the wallet debit fails.
      if (!session && booking) {
        await Booking.deleteOne({ _id: booking._id }).catch(() => {});
      }
      throw error;
    }
  });

  if (method !== 'online') {
    await Notification.create({
      user: req.user._id,
      type: 'booking',
      title: 'Booking requested',
      message: `Your booking with ${influencer.name} for ${booking.date} is waiting for confirmation.`,
      route: `/booking/${code}`,
    });

    await notifyCreator(influencer._id, {
      type: 'booking',
      title: 'New booking request',
      message: `${booking.businessName} requested a reel shoot on ${booking.date} at ${booking.time}.`,
      route: `/requests/${code}`,
    });

    await ensureThread(req.user, influencer);
  }

  res.status(201).json({
    success: true,
    message: method === 'online' ? 'Complete payment to send your booking request' : 'Booking confirmed',
    data:
      method === 'online'
        ? { booking: toBooking(booking, influencer), payment: checkoutData(paymentIntent) }
        : toBooking(booking, influencer),
  });
});

const listBookings = asyncHandler(async (req, res) => {
  const { status, page, limit } = req.query;
  const { skip } = getPagination({ page, limit }, { limit: 20, maxLimit: 50 });
  const filter = { user: req.user._id };
  if (status && status !== 'all') filter.status = status;

  const sort = status === 'upcoming' ? { date: 1, time: 1 } : { createdAt: -1 };

  const [total, bookings] = await Promise.all([
    Booking.countDocuments(filter),
    Booking.find(filter).sort(sort).skip(skip).limit(limit),
  ]);
  await Promise.all(bookings.map(ensureAcceptedOtp));

  const influencerMap = await loadInfluencerMap(bookings);
  const reviewedCodes = bookings.length
    ? new Set(
        (
          await Review.find({
            user: req.user._id,
            bookingCode: { $in: bookings.map((booking) => booking.code) },
          })
            .select('bookingCode')
            .lean()
        ).map((review) => review.bookingCode),
      )
    : new Set();
  const data = bookings.map((booking) =>
    ({
      ...toBooking(booking, influencerMap.get(String(booking.influencer))),
      reviewed: reviewedCodes.has(booking.code),
    }),
  );

  // Sort same-day bookings by clock time (string compare would put 04:00 PM before 10:00 AM).
  if (status === 'upcoming') {
    data.sort((a, b) => {
      if (a.date === b.date) return timeRank(a.time) - timeRank(b.time);
      return a.date < b.date ? -1 : 1;
    });
  }

  res.json({
    success: true,
    data,
    meta: buildMeta(total, page, limit),
  });
});

const getBookingStats = asyncHandler(async (req, res) => {
  const user = req.user._id;
  const [upcoming, completed, cancelled, totals] = await Promise.all([
    Booking.countDocuments({ user, status: 'upcoming' }),
    Booking.countDocuments({ user, status: 'completed' }),
    Booking.countDocuments({ user, status: 'cancelled' }),
    Booking.aggregate([
      { $match: { user: user, status: { $ne: 'cancelled' } } },
      { $group: { _id: null, totalBooked: { $sum: '$amount' } } },
    ]),
  ]);

  res.json({
    success: true,
    data: {
      upcoming,
      completed,
      cancelled,
      totalBooked: totals[0] ? totals[0].totalBooked : 0,
    },
  });
});

const getBooking = asyncHandler(async (req, res) => {
  let booking = await Booking.findOne({ code: req.params.id, user: req.user._id });
  if (!booking) throw new ApiError(404, 'Booking not found.');
  if (
    booking.status === 'cancelled' &&
    booking.paymentMethod === 'online' &&
    booking.paymentStatus === 'refund_pending'
  ) {
    await processBookingRefund(booking).catch((error) =>
      logger.warn(`Refund reconciliation deferred for booking ${booking.code}: ${error.message}`),
    );
    booking = await Booking.findOne({ code: booking.code, user: req.user._id });
  }
  await ensureAcceptedOtp(booking);

  const influencer = await Influencer.findById(booking.influencer);
  const reviewed = Boolean(
    await Review.exists({ bookingCode: booking.code, user: req.user._id }),
  );
  res.json({
    success: true,
    data: { ...toBooking(booking, influencer), reviewed },
  });
});

const getBookingPaymentOrder = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ code: req.params.id, user: req.user._id });
  if (!booking) throw new ApiError(404, 'Booking not found.');
  if (booking.paymentMethod !== 'online' || booking.paid || booking.status !== 'upcoming') {
    throw new ApiError(400, 'This booking does not have an outstanding online payment.');
  }
  const intent = await PaymentIntent.findOne({
    bookingCode: booking.code,
    user: req.user._id,
    purpose: 'booking_payment',
  });
  if (!intent) throw new ApiError(404, 'Payment request not found.');
  if (intent.status === 'captured') throw new ApiError(409, 'This booking is already paid.');

  res.json({
    success: true,
    data: { booking: toBooking(booking), payment: checkoutData(intent) },
  });
});

const verifyBookingPayment = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ code: req.params.id, user: req.user._id });
  if (!booking) throw new ApiError(404, 'Booking not found.');
  if (booking.paymentMethod !== 'online') {
    throw new ApiError(400, 'This booking does not use online payment.');
  }
  const intent = await PaymentIntent.findOne({
    bookingCode: booking.code,
    user: req.user._id,
    purpose: 'booking_payment',
  });
  if (!intent) throw new ApiError(404, 'Payment request not found.');
  await verifyAndCapturePayment({
    intent,
    paymentId: req.body.paymentId,
    signature: req.body.signature,
  });

  const [freshBooking, influencer] = await Promise.all([
    Booking.findOne({ code: booking.code }),
    Influencer.findById(booking.influencer),
  ]);
  res.json({
    success: true,
    message:
      freshBooking.paymentStatus === 'refund_pending'
        ? 'Payment was received; refund processing has started for the cancelled booking.'
        : 'Payment verified and booking request sent',
    data: toBooking(freshBooking, influencer),
  });
});

const cancelBooking = asyncHandler(async (req, res) => {
  let booking;
  let influencer;
  let refunded = false;
  let refundPending = false;
  let refundFailed = false;

  await withAtomicTransaction(async (session) => {
    booking = await withSession(
      Booking.findOne({ code: req.params.id, user: req.user._id }),
      session,
    );
    if (!booking) throw new ApiError(404, 'Booking not found.');
    if (booking.status === 'cancelled') throw new ApiError(400, 'This booking is already cancelled.');
    if (booking.status !== 'upcoming') {
      throw new ApiError(400, 'Only upcoming bookings can be cancelled.');
    }

    influencer = await withSession(Influencer.findById(booking.influencer), session);
    const promotion = PROMOTIONS.find((item) => item._id === booking.promotionId);

    booking.status = 'cancelled';
    booking.cancelledAt = new Date();
    booking.cancellationReason = req.body.reason || '';

    if (booking.paid && !booking.refunded) {
      const result = await refundBookingPayment({
        booking,
        customerId: req.user._id,
        subtitle: `${influencer ? influencer.name : 'Creator'} · ${
          promotion ? promotion.name : 'Shoot + Reel Post'
        }`,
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

  await Notification.create({
    user: req.user._id,
    type: 'booking',
    title: 'Booking cancelled',
    message: refunded
      ? `Your booking ${booking.code} for ${booking.date} has been cancelled and payment refunded.`
      : refundPending
        ? `Your booking ${booking.code} has been cancelled. The online refund is processing.`
        : refundFailed
          ? `Your booking ${booking.code} has been cancelled. The online refund needs support review.`
          : `Your booking ${booking.code} for ${booking.date} has been cancelled.`,
    route: `/booking/${booking.code}`,
  });

  res.json({
    success: true,
    message: refunded
      ? 'Booking cancelled and payment refunded'
      : refundPending
        ? 'Booking cancelled; online refund is processing'
        : refundFailed
          ? 'Booking cancelled; refund needs support review'
          : 'Booking cancelled',
    data: toBooking(booking, influencer),
  });
});

const rescheduleBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ code: req.params.id, user: req.user._id });
  if (!booking) throw new ApiError(404, 'Booking not found.');
  if (booking.status !== 'upcoming') {
    throw new ApiError(400, 'Only upcoming bookings can be rescheduled.');
  }
  if (req.body.date < toIsoDate()) {
    throw new ApiError(400, 'Choose today or a future date for the shoot.');
  }
  if (req.body.date === toIsoDate() && timeRank(req.body.time) <= minutesNow()) {
    throw new ApiError(400, 'That time slot has already passed. Choose a later slot.');
  }

  const clash = await Booking.findOne({
    _id: { $ne: booking._id },
    user: req.user._id,
    influencer: booking.influencer,
    date: req.body.date,
    time: req.body.time,
    status: 'upcoming',
  });
  if (clash) {
    throw new ApiError(409, 'You already have a booking with this creator at that time.');
  }

  booking.date = req.body.date;
  booking.time = req.body.time;
  await booking.save();

  const influencer = await Influencer.findById(booking.influencer);
  await Notification.create({
    user: req.user._id,
    type: 'reminder',
    title: 'Booking rescheduled',
    message: `Your shoot is now on ${booking.date} at ${booking.time}.`,
    route: `/booking/${booking.code}`,
  });

  res.json({ success: true, message: 'Booking rescheduled', data: toBooking(booking, influencer) });
});

module.exports = {
  createBooking,
  listBookings,
  getBookingStats,
  getBooking,
  getBookingPaymentOrder,
  verifyBookingPayment,
  cancelBooking,
  rescheduleBooking,
};
