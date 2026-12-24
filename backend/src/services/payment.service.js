/**
 * Payment order creation, capture verification and refund reconciliation.
 */
const PaymentIntent = require('../models/PaymentIntent');
const Booking = require('../models/Booking');
const Influencer = require('../models/Influencer');
const User = require('../models/User');
const Notification = require('../models/Notification');
const Transaction = require('../models/Transaction');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');
const razorpay = require('./razorpay.service');
const { withAtomicTransaction, withSession, applyLedgerEntry, recordExternalLedgerEntry } = require('./wallet.service');
const { ensureThread } = require('./thread.service');
const { notifyCreator } = require('./notify.service');

function checkoutData(intent) {
  return {
    reference: String(intent._id),
    orderId: intent.orderId,
    keyId: razorpay.isPaymentConfigured() ? require('../config/env').razorpay.keyId : '',
    amount: Math.round(intent.amount * 100),
    currency: intent.currency,
  };
}

async function createPaymentIntent({ userId, purpose, requestKey, amount, method = 'online', bookingCode = '' }) {
  razorpay.assertPaymentConfigured();
  const existing = await PaymentIntent.findOne({ user: userId, purpose, requestKey });
  if (existing) {
    if (
      existing.amount !== amount ||
      existing.bookingCode !== bookingCode ||
      existing.method !== method
    ) {
      throw new ApiError(409, 'This payment request key was already used for different details.');
    }
    return existing;
  }

  const receipt = `CB-${String(requestKey).replace(/[^a-z0-9]/gi, '').slice(0, 37)}`;
  const order = await razorpay.createOrder({
    amount,
    receipt,
    purpose,
    userId,
    bookingCode,
  });
  if (
    !order?.id ||
    Number(order.amount) !== Math.round(amount * 100) ||
    order.currency !== 'INR'
  ) {
    throw new ApiError(502, 'Payment provider returned an invalid order.');
  }

  try {
    return await PaymentIntent.create({
      user: userId,
      purpose,
      requestKey,
      amount,
      currency: 'INR',
      method,
      bookingCode,
      orderId: order.id,
      status: 'pending',
    });
  } catch (error) {
    if (error?.code === 11000) {
      const winner = await PaymentIntent.findOne({ user: userId, purpose, requestKey });
      if (winner) {
        if (
          winner.amount !== amount ||
          winner.bookingCode !== bookingCode ||
          winner.method !== method
        ) {
          throw new ApiError(409, 'This payment request key was already used for different details.');
        }
        return winner;
      }
    }
    throw error;
  }
}

function assertGatewayPaymentMatches(intent, payment) {
  if (
    !payment ||
    payment.order_id !== intent.orderId ||
    Number(payment.amount) !== Math.round(intent.amount * 100) ||
    payment.currency !== intent.currency
  ) {
    throw new ApiError(400, 'Payment details do not match this order.');
  }
}

async function fulfillCapturedPayment(intentId, payment) {
  let intent;
  let applied = false;
  await withAtomicTransaction(async (session) => {
    intent = await withSession(PaymentIntent.findById(intentId), session);
    if (!intent) throw new ApiError(404, 'Payment request not found.');
    assertGatewayPaymentMatches(intent, payment);
    if (['captured', 'refund_pending', 'refund_failed', 'refunded'].includes(intent.status)) {
      if (intent.paymentId && intent.paymentId !== payment.id) {
        throw new ApiError(409, 'A different payment was already recorded for this order.');
      }
      return;
    }

    if (intent.purpose === 'wallet_topup') {
      await applyLedgerEntry({
        userId: intent.user,
        delta: intent.amount,
        key: `payment:${intent._id}:capture`,
        title: 'Wallet top-up',
        subtitle: 'Added via Razorpay',
        kind: 'topup',
        method: payment.method || intent.method,
        reference: payment.id,
        allowNegative: true,
        session,
      });
    } else {
      const booking = await withSession(Booking.findOne({ code: intent.bookingCode, user: intent.user }), session);
      if (!booking) throw new ApiError(409, 'The booking linked to this payment could not be found.');
      await recordExternalLedgerEntry({
        userId: intent.user,
        type: 'debit',
        amount: intent.amount,
        key: `booking:${booking.code}:payment`,
        title: 'Booking payment',
        subtitle: 'Paid via Razorpay',
        kind: 'booking_payment',
        method: 'online',
        reference: payment.id,
        status: 'completed',
        session,
      });
      booking.paid = true;
      booking.paymentStatus = 'paid';
      booking.paidAt = booking.paidAt || new Date();
      booking.paymentReference = payment.id;
      await booking.save(session ? { session } : undefined);
    }

    intent.status = 'captured';
    intent.paymentId = payment.id;
    intent.providerStatus = payment.status || 'captured';
    intent.failureReason = '';
    await intent.save(session ? { session } : undefined);
    applied = true;
  });

  if (applied && intent.purpose === 'booking_payment') {
    const booking = await Booking.findOne({ code: intent.bookingCode });
    if (booking && booking.status !== 'cancelled') {
      const [customer, influencer] = await Promise.all([
        User.findById(booking.user),
        Influencer.findById(booking.influencer),
      ]);
      if (customer && influencer) {
        await Notification.create({
          user: customer._id,
          type: 'booking',
          title: 'Booking request sent',
          message: `Your payment was confirmed. ${influencer.name} can now review your request.`,
          route: `/booking/${booking.code}`,
        }).catch((error) => logger.warn(`Booking payment notification failed: ${error.message}`));
        await notifyCreator(influencer._id, {
          type: 'booking',
          title: 'New paid booking request',
          message: `${booking.businessName} requested a reel shoot on ${booking.date} at ${booking.time}.`,
          route: `/requests/${booking.code}`,
        });
        await ensureThread(customer, influencer).catch((error) =>
          logger.warn(`Booking payment thread creation failed: ${error.message}`),
        );
      }
    }
  }

  if (intent.purpose === 'booking_payment') {
    const booking = await Booking.findOne({ code: intent.bookingCode });
    if (booking?.status === 'cancelled' && intent.refundStatus !== 'processed') {
      await processBookingRefund(booking).catch((error) =>
        logger.error(`Could not initiate refund for cancelled booking ${booking.code}: ${error.message}`),
      );
    }
  }

  return { intent, applied };
}

async function verifyAndCapturePayment({ intent, paymentId, signature }) {
  if (!intent) throw new ApiError(404, 'Payment request not found.');
  if (['captured', 'refund_pending', 'refund_failed', 'refunded'].includes(intent.status)) {
    if (intent.paymentId && intent.paymentId !== paymentId) {
      throw new ApiError(409, 'A different payment was already recorded for this order.');
    }
    return { intent, applied: false };
  }
  if (!razorpay.verifyPaymentSignature(intent.orderId, paymentId, signature)) {
    throw new ApiError(400, 'Payment signature is invalid.');
  }

  let payment = await razorpay.fetchPayment(paymentId);
  assertGatewayPaymentMatches(intent, payment);
  if (payment.status === 'authorized') {
    payment = await razorpay.capturePayment(paymentId, intent.amount);
  }
  if (payment.status === 'failed') {
    intent.status = 'failed';
    intent.providerStatus = payment.status;
    intent.failureReason =
      payment.error_description || payment.error_reason || payment.error_code || 'Payment failed';
    await intent.save();
    throw new ApiError(409, 'Payment failed. You can retry securely; no wallet credit was made.');
  }
  if (payment.status !== 'captured') {
    const error = new ApiError(409, 'Payment is not captured yet. Please wait and check again.');
    error.paymentPending = true;
    throw error;
  }
  return fulfillCapturedPayment(intent._id, payment);
}

async function processPaymentCaptured(payment) {
  if (!payment?.order_id || !payment?.id) return false;
  const intent = await PaymentIntent.findOne({ orderId: payment.order_id });
  if (!intent) {
    logger.warn(`Received captured payment for unknown Razorpay order ${payment.order_id}`);
    return false;
  }
  assertGatewayPaymentMatches(intent, payment);
  await fulfillCapturedPayment(intent._id, payment);
  return true;
}

async function processPaymentFailed(payment) {
  if (!payment?.order_id || !payment?.id) return false;
  const intent = await PaymentIntent.findOne({ orderId: payment.order_id });
  if (!intent) return false;
  assertGatewayPaymentMatches(intent, payment);
  if (['captured', 'refund_pending', 'refund_failed', 'refunded'].includes(intent.status)) return false;
  intent.status = 'failed';
  intent.providerStatus = payment.status || 'failed';
  intent.failureReason =
    payment.error_description || payment.error_reason || payment.error_code || 'Payment failed';
  await intent.save();
  return true;
}

async function setRefundState(intent, refundStatus, refundId = '', failureReason = '') {
  const currentIntent = await PaymentIntent.findById(intent._id);
  if (!currentIntent) return 'refund_pending';
  // Webhook deliveries can arrive out of order. Never downgrade a completed
  // refund, or replace a definitive failure with an older "created" event.
  if (currentIntent.refundStatus === 'processed') return 'refunded';
  if (currentIntent.refundStatus === 'failed' && refundStatus === 'pending') return 'refund_failed';

  const mappedPaymentStatus =
    refundStatus === 'processed'
      ? 'refunded'
      : refundStatus === 'failed'
        ? 'refund_failed'
        : 'refund_pending';
  currentIntent.refundStatus = refundStatus;
  currentIntent.status = mappedPaymentStatus;
  if (refundId) currentIntent.refundId = refundId;
  currentIntent.failureReason = failureReason;
  await currentIntent.save();

  const transactionStatus =
    refundStatus === 'processed' ? 'completed' : refundStatus === 'failed' ? 'failed' : 'pending';
  await Transaction.updateOne(
      { key: `booking:${currentIntent.bookingCode}:refund` },
    { $set: { status: transactionStatus } },
  );
  if (refundStatus === 'processed') {
    await Transaction.updateOne(
      { key: `booking:${currentIntent.bookingCode}:payment` },
      { $set: { status: 'refunded' } },
    );
  }
  await Booking.updateOne(
    { code: currentIntent.bookingCode },
    {
      $set: {
        paymentStatus: mappedPaymentStatus,
        refunded: refundStatus === 'processed',
      },
    },
  );
  return mappedPaymentStatus;
}

async function processBookingRefund(booking) {
  if (!booking || booking.paymentMethod !== 'online' || !booking.paid) {
    return { status: 'not_applicable' };
  }
  const intent = await PaymentIntent.findOne({
    bookingCode: booking.code,
    purpose: 'booking_payment',
    status: { $in: ['captured', 'refund_pending', 'refund_failed', 'refunded'] },
  });
  if (!intent?.paymentId) {
    // Legacy simulated online payments have no captured gateway payment to refund.
    await Booking.updateOne(
      { code: booking.code },
      { $set: { paymentStatus: 'refund_failed', refunded: false } },
    );
    return { status: 'refund_failed' };
  }
  if (intent.refundStatus === 'processed') return { status: 'refunded' };

  const idempotencyKey = intent.refundIdempotencyKey || `cb-refund-${intent._id}`;
  const receipt = intent.refundReceipt || `CBR-${booking.code}`.slice(0, 40);
  intent.refundStatus = 'pending';
  intent.status = 'refund_pending';
  intent.refundIdempotencyKey = idempotencyKey;
  intent.refundReceipt = receipt;
  await intent.save();
  await recordExternalLedgerEntry({
    userId: intent.user,
    type: 'credit',
    amount: intent.amount,
    key: `booking:${booking.code}:refund`,
    title: 'Booking refund',
    subtitle: 'Refund to original payment method',
    kind: 'booking_refund',
    method: 'online',
    reference: intent.paymentId,
    status: 'pending',
  });
  await Booking.updateOne(
    { code: booking.code },
    { $set: { paymentStatus: 'refund_pending', refunded: false } },
  );

  try {
    const refund = await razorpay.createRefund({
      paymentId: intent.paymentId,
      amount: intent.amount,
      receipt,
      idempotencyKey,
      bookingCode: booking.code,
    });
    const status = refund.status === 'processed' ? 'processed' : refund.status === 'failed' ? 'failed' : 'pending';
    await setRefundState(intent, status, refund.id || '', refund.failure_reason || '');
    return { status: status === 'processed' ? 'refunded' : status === 'failed' ? 'refund_failed' : 'refund_pending' };
  } catch (error) {
    if (Number(error.providerStatus) >= 400 && Number(error.providerStatus) < 500 && !error.uncertain) {
      await setRefundState(intent, 'failed', '', error.message);
      return { status: 'refund_failed' };
    }
    // Network/5xx outcomes are ambiguous. Keep the operation pending and use
    // the same Razorpay idempotency key on every retry.
    logger.warn(`Razorpay refund status is pending for booking ${booking.code}: ${error.message}`);
    return { status: 'refund_pending' };
  }
}

async function processRefundWebhook(refund, status) {
  const paymentId = refund?.payment_id;
  if (!paymentId) return false;
  const intent = await PaymentIntent.findOne({ paymentId, purpose: 'booking_payment' });
  if (!intent) return false;
  if (Number(refund.amount) && Number(refund.amount) !== Math.round(intent.amount * 100)) {
    logger.error(`Ignoring partial/unexpected refund event for booking ${intent.bookingCode}`);
    return false;
  }
  if (intent.refundId && refund.id && intent.refundId !== refund.id) return false;
  await setRefundState(intent, status, refund.id || intent.refundId, refund.failure_reason || '');
  return true;
}

module.exports = {
  checkoutData,
  createPaymentIntent,
  verifyAndCapturePayment,
  processPaymentCaptured,
  processPaymentFailed,
  processBookingRefund,
  processRefundWebhook,
};
