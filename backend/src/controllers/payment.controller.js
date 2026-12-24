/**
 * Customer payment order endpoints and the signed Razorpay webhook receiver.
 */
const PaymentIntent = require('../models/PaymentIntent');
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { toTransaction } = require('../utils/serializers');
const razorpay = require('../services/razorpay.service');
const {
  checkoutData,
  createPaymentIntent,
  verifyAndCapturePayment,
  processPaymentCaptured,
  processPaymentFailed,
  processRefundWebhook,
} = require('../services/payment.service');
const { processPayoutWebhook } = require('../services/payout.service');
const logger = require('../utils/logger');

const getCapabilities = asyncHandler(async (_req, res) => {
  res.json({
    success: true,
    data: {
      customerPaymentsEnabled:
        razorpay.isPaymentConfigured() && razorpay.isPaymentWebhookConfigured(),
      creatorPayoutsEnabled: razorpay.isPayoutConfigured(),
    },
  });
});

const createTopUpOrder = asyncHandler(async (req, res) => {
  const intent = await createPaymentIntent({
    userId: req.user._id,
    purpose: 'wallet_topup',
    requestKey: req.body.requestKey,
    amount: req.body.amount,
    method: req.body.method,
  });
  res.status(201).json({
    success: true,
    message: intent.status === 'captured' ? 'Top-up already paid' : 'Complete payment to top up your wallet',
    data: {
      payment: intent.status === 'captured' ? null : checkoutData(intent),
      alreadyPaid: intent.status === 'captured',
    },
  });
});

const verifyTopUp = asyncHandler(async (req, res) => {
  const intent = await PaymentIntent.findOne({
    _id: req.params.id,
    user: req.user._id,
    purpose: 'wallet_topup',
  });
  if (!intent) throw new ApiError(404, 'Payment request not found.');
  await verifyAndCapturePayment({
    intent,
    paymentId: req.body.paymentId,
    signature: req.body.signature,
  });

  const [user, transaction] = await Promise.all([
    User.findById(req.user._id),
    Transaction.findOne({ key: `payment:${intent._id}:capture` }),
  ]);
  res.json({
    success: true,
    message: 'Payment verified and wallet credited',
    data: {
      balance: user ? user.walletBalance : req.user.walletBalance,
      transaction: transaction ? toTransaction(transaction) : null,
    },
  });
});

const legacyTopUp = asyncHandler(async (_req, _res) => {
  throw new ApiError(410, 'Top-ups now require verified Razorpay Checkout. Start a payment order first.');
});

const handleRazorpayWebhook = asyncHandler(async (req, res) => {
  if (!Buffer.isBuffer(req.rawBody)) {
    throw new ApiError(400, 'Raw webhook body is missing.');
  }
  const event = String(req.body?.event || '');
  const payoutEvent = event.startsWith('payout.');
  const webhookSecret = payoutEvent ? env.razorpayX.webhookSecret : env.razorpay.webhookSecret;
  const signature = req.get('x-razorpay-signature');
  if (!razorpay.verifyWebhookSignature(req.rawBody, signature, webhookSecret)) {
    throw new ApiError(400, 'Invalid Razorpay webhook signature.');
  }

  if (event === 'payment.captured') {
    const payment = req.body?.payload?.payment?.entity;
    await processPaymentCaptured(payment);
  } else if (event === 'payment.failed') {
    const payment = req.body?.payload?.payment?.entity;
    await processPaymentFailed(payment);
  } else if (event === 'refund.processed' || event === 'refund.failed' || event === 'refund.created') {
    const refund = req.body?.payload?.refund?.entity;
    const status =
      event === 'refund.processed' ? 'processed' : event === 'refund.failed' ? 'failed' : 'pending';
    await processRefundWebhook(refund, status);
  } else if (payoutEvent) {
    const payout = req.body?.payload?.payout?.entity;
    if (payout) await processPayoutWebhook(payout);
  } else {
    logger.info(`Ignoring unhandled Razorpay event: ${event || 'unknown'}`);
  }

  res.json({ success: true, received: true });
});

module.exports = {
  getCapabilities,
  createTopUpOrder,
  verifyTopUp,
  legacyTopUp,
  handleRazorpayWebhook,
};
