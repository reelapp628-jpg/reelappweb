/**
 * RazorpayX payout reservation and asynchronous status reconciliation.
 */
const crypto = require('crypto');
const PayoutRequest = require('../models/PayoutRequest');
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');
const razorpay = require('./razorpay.service');
const { withAtomicTransaction, withSession, applyLedgerEntry } = require('./wallet.service');

async function getOrReservePayout({ user, amount, upi, requestKey }) {
  let payout = await PayoutRequest.findOne({ user: user._id, requestKey });
  if (payout && (payout.amount !== amount || payout.upi !== upi)) {
    throw new ApiError(409, 'This withdrawal request key was already used for different details.');
  }

  if (!payout) {
    payout = new PayoutRequest({
      user: user._id,
      requestKey,
      providerIdempotencyKey: crypto.randomUUID(),
      amount,
      upi,
      beneficiaryName: user.name,
      beneficiaryEmail: user.email,
      beneficiaryPhone: user.phone || '',
      status: 'pending',
    });
    payout.referenceId = `CBW-${payout._id}`;
    try {
      await payout.save();
    } catch (error) {
      if (error?.code !== 11000) throw error;
      payout = await PayoutRequest.findOne({ user: user._id, requestKey });
      if (!payout || payout.amount !== amount || payout.upi !== upi) {
        throw new ApiError(409, 'This withdrawal request key was already used for different details.');
      }
    }
  }

  if (['processed', 'failed', 'reversed'].includes(payout.status)) return payout;

  payout = await withAtomicTransaction(async (session) => {
    const current = await withSession(PayoutRequest.findById(payout._id), session);
    if (!current) throw new ApiError(404, 'Withdrawal request not found.');
    if (['processed', 'failed', 'reversed'].includes(current.status)) return current;

    const ledger = await applyLedgerEntry({
      userId: user._id,
      delta: -amount,
      key: `withdrawal:${user._id}:${requestKey}`,
      title: 'Withdrawal',
      subtitle: `To ${upi}`,
      kind: 'withdrawal',
      method: 'upi',
      reference: current.referenceId,
      status: 'pending',
      allowNegative: false,
      insufficientMessage: 'Not enough available balance for this withdrawal.',
      session,
    });

    current.transaction = ledger.transaction._id;
    await current.save(session ? { session } : undefined);
    await User.updateOne(
      { _id: user._id },
      { $set: { payoutUpi: upi } },
      session ? { session } : {},
    );
    return current;
  });

  return payout;
}

async function refundFailedPayout(payout, providerStatus, reason = '') {
  let applied = false;
  await withAtomicTransaction(async (session) => {
    const current = await withSession(PayoutRequest.findById(payout._id), session);
    if (!current || current.status === 'reversed') return;
    if (current.status === 'failed' && providerStatus !== 'reversed') return;
    if (current.status === 'processed' && providerStatus !== 'reversed') return;
    await applyLedgerEntry({
      userId: current.user,
      delta: current.amount,
      key: `withdrawal:${current._id}:reversal`,
      title: 'Withdrawal reversal',
      subtitle: reason || 'Payout was not completed',
      kind: 'withdrawal_reversal',
      method: 'razorpayx',
      reference: current.referenceId,
      allowNegative: true,
      session,
    });
    current.status = providerStatus === 'reversed' ? 'reversed' : 'failed';
    current.failureReason = reason;
    await current.save(session ? { session } : undefined);
    if (current.transaction) {
      await Transaction.updateOne(
        { _id: current.transaction },
        { $set: { status: 'failed' } },
        session ? { session } : {},
      );
    }
    applied = true;
  });
  return applied;
}

async function applyProviderPayoutStatus(payout, providerStatus, providerPayout = {}) {
  if (!payout) return false;
  const normalized = String(providerStatus || '').toLowerCase();
  if (['failed', 'rejected', 'cancelled', 'reversed'].includes(normalized)) {
    return refundFailedPayout(
      payout,
      normalized === 'reversed' ? 'reversed' : 'failed',
      providerPayout.failure_reason || providerPayout.status_details?.description || normalized,
    );
  }

  const mapped = ['processed'].includes(normalized)
    ? 'processed'
    : ['queued', 'processing', 'pending'].includes(normalized)
      ? normalized
      : 'pending';

  await withAtomicTransaction(async (session) => {
    const current = await withSession(PayoutRequest.findById(payout._id), session);
    if (!current || ['failed', 'reversed'].includes(current.status)) return;
    if (current.status === 'processed') return;
    current.status = mapped;
    if (providerPayout.id) current.payoutId = providerPayout.id;
    if (providerPayout.utr) current.utr = providerPayout.utr;
    current.failureReason = '';
    await current.save(session ? { session } : undefined);
    if (current.transaction) {
      await Transaction.updateOne(
        { _id: current.transaction },
        { $set: { status: mapped === 'processed' ? 'completed' : 'pending' } },
        session ? { session } : {},
      );
    }
  });
  return true;
}

async function submitPayout(payout) {
  if (!payout) throw new ApiError(404, 'Withdrawal request not found.');
  if (['processed', 'failed', 'reversed'].includes(payout.status) || payout.payoutId) return payout;

  try {
    const response = await razorpay.createPayout({
      amount: payout.amount,
      upi: payout.upi,
      name: payout.beneficiaryName,
      email: payout.beneficiaryEmail,
      phone: payout.beneficiaryPhone,
      referenceId: payout.referenceId,
      idempotencyKey: payout.providerIdempotencyKey,
      contactId: payout.contactId,
      fundAccountId: payout.fundAccountId,
      onContactCreated: async (contactId) => {
        payout.contactId = contactId;
        await payout.save();
      },
      onFundAccountCreated: async (fundAccountId) => {
        payout.fundAccountId = fundAccountId;
        await payout.save();
      },
    });
    await applyProviderPayoutStatus(payout, response.status, response);
    return (await PayoutRequest.findById(payout._id)) || payout;
  } catch (error) {
    if (Number(error.providerStatus) >= 400 && Number(error.providerStatus) < 500 && !error.uncertain) {
      await refundFailedPayout(payout, 'failed', error.message);
      throw new ApiError(400, `Payout could not be started. The reserved balance was returned. ${error.message}`);
    }
    logger.warn(`RazorpayX payout ${payout.referenceId} remains pending: ${error.message}`);
    // A timeout/5xx can happen after Razorpay created the payout. Do not release
    // funds or submit with a new key; retries use the persisted key and payload.
    return (await PayoutRequest.findById(payout._id)) || payout;
  }
}

async function processPayoutWebhook(providerPayout) {
  const payout = await PayoutRequest.findOne({
    $or: [
      ...(providerPayout.id ? [{ payoutId: providerPayout.id }] : []),
      ...(providerPayout.reference_id ? [{ referenceId: providerPayout.reference_id }] : []),
    ],
  });
  if (!payout) {
    logger.warn(`Received RazorpayX payout event for unknown payout ${providerPayout.id || ''}`);
    return false;
  }
  await applyProviderPayoutStatus(payout, providerPayout.status, providerPayout);
  return true;
}

module.exports = {
  getOrReservePayout,
  submitPayout,
  processPayoutWebhook,
};
