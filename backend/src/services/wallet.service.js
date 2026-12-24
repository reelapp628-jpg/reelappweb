/**
 * Wallet ledger helpers.
 *
 * Every balance-changing operation writes a Transaction with a deterministic
 * `key` so retries can never double-debit or double-credit a wallet. When the
 * MongoDB deployment supports multi-document transactions (Atlas / replica
 * set) writes are wrapped atomically; standalone local MongoDB falls back to
 * the same idempotent operations without a session.
 */
const mongoose = require('mongoose');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const ApiError = require('../utils/ApiError');
const env = require('../config/env');
const { getBookingMoney, formatFeePercent } = require('../utils/pricing');

function transactionUnavailableError(cause) {
  const error = new ApiError(
    503,
    'Wallet and payment operations are temporarily unavailable. The database must support transactions.',
  );
  error.cause = cause;
  return error;
}

function isUnsupportedTransactionError(error) {
  if (!error) return false;
  const message = String(error.message || '');
  const code = error.code;
  return (
    code === 20 ||
    code === 303 ||
    /Transaction numbers are only allowed on a replica set member or mongos/i.test(message) ||
    /Transactions are not supported/i.test(message) ||
    /does not support transactions/i.test(message)
  );
}

/** Runs `work(session)` atomically when supported, otherwise runs it directly. */
async function withAtomicTransaction(work) {
  let session;
  try {
    session = await mongoose.startSession();
  } catch (error) {
    if (env.isProduction) throw transactionUnavailableError(error);
    return work(null);
  }

  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (error) {
    // A rejected business rule (e.g. insufficient balance) must reach the app
    // unchanged; only retry without a session when transactions aren't available.
    if (isUnsupportedTransactionError(error)) {
      if (env.isProduction) throw transactionUnavailableError(error);
      return work(null);
    }
    throw error;
  } finally {
    await session.endSession();
  }
}

function withSession(query, session) {
  return session ? query.session(session) : query;
}

async function findExistingTransaction(key, session) {
  if (!key) return null;
  return withSession(Transaction.findOne({ key }), session);
}

async function createTransaction(payload, session) {
  try {
    const [created] = await Transaction.create([payload], session ? { session } : {});
    return created;
  } catch (error) {
    // Unique key race: return the transaction that won the race.
    if (error?.code === 11000 && payload.key) {
      const existing = await findExistingTransaction(payload.key, session);
      if (existing) return existing;
    }
    throw error;
  }
}

/**
 * Records a transaction that does not move wallet balance (e.g. an online
 * booking payment/refund). Still idempotent through `key`.
 */
async function recordExternalLedgerEntry({
  userId,
  type,
  amount,
  key,
  title,
  subtitle = '',
  kind = '',
  method = '',
  reference = '',
  status = 'completed',
  session = null,
}) {
  const existing = await findExistingTransaction(key, session);
  if (existing) return existing;
  return createTransaction(
    {
      user: userId,
      title,
      subtitle,
      amount: Math.abs(amount),
      type,
      status,
      method,
      reference,
      kind,
      key,
      walletAffected: false,
    },
    session,
  );
}

/**
 * Atomically adjusts a user's wallet and records the matching ledger entry.
 *
 * - Positive delta = credit, negative delta = debit.
 * - With `allowNegative: false` a debit fails unless the wallet has enough
 *   balance (checked in the same atomic update).
 * - Reusing a `key` returns the original transaction without touching the
 *   balance again.
 */
async function applyLedgerEntry({
  userId,
  delta,
  key,
  title,
  subtitle = '',
  kind = '',
  method = '',
  reference = '',
  status = 'completed',
  allowNegative = true,
  insufficientMessage = 'Not enough wallet balance.',
  session = null,
}) {
  const existing = await findExistingTransaction(key, session);
  if (existing) {
    const user = await withSession(User.findById(userId), session);
    return { user, transaction: existing, applied: false };
  }

  const amount = Math.abs(delta);
  const query = { _id: userId };
  if (!allowNegative && delta < 0) {
    query.walletBalance = { $gte: amount };
  }

  const transactionPayload =
    delta !== 0
      ? {
          user: userId,
          title,
          subtitle,
          amount,
          type: delta > 0 ? 'credit' : 'debit',
          status,
          method,
          reference,
          kind,
          key,
          walletAffected: true,
        }
      : null;

  // Standalone fallback (no session): reserve the unique ledger key BEFORE
  // moving the wallet balance. Concurrent retries with the same key then
  // cannot both apply the delta; the loser sees the existing transaction.
  if (!session && transactionPayload) {
    let transaction;
    try {
      transaction = await Transaction.create(transactionPayload);
    } catch (error) {
      if (error?.code === 11000 && key) {
        const winner = await findExistingTransaction(key, null);
        if (winner) {
          const existingUser = await User.findById(userId);
          return { user: existingUser, transaction: winner, applied: false };
        }
      }
      throw error;
    }

    let user;
    try {
      user = await User.findOneAndUpdate(query, { $inc: { walletBalance: delta } }, { new: true });
    } catch (error) {
      await Transaction.deleteOne({ _id: transaction._id }).catch(() => {});
      throw error;
    }
    if (!user) {
      // Balance rule failed (or user disappeared): remove the reserved ledger
      // entry so a later retry after adding funds can succeed.
      await Transaction.deleteOne({ _id: transaction._id }).catch(() => {});
      if (!allowNegative && delta < 0) {
        throw new ApiError(400, insufficientMessage);
      }
      throw new ApiError(404, 'Account not found.');
    }
    return { user, transaction, applied: true };
  }

  const user = await withSession(
    User.findOneAndUpdate(query, { $inc: { walletBalance: delta } }, { new: true }),
    session,
  );

  if (!user) {
    if (!allowNegative && delta < 0) {
      throw new ApiError(400, insufficientMessage);
    }
    throw new ApiError(404, 'Account not found.');
  }

  let transaction = null;
  if (transactionPayload) {
    transaction = await createTransaction(transactionPayload, session);
  }

  return { user, transaction, applied: true };
}

/**
 * Refunds a paid booking to the customer when it is cancelled/declined.
 * Wallet refunds are credited atomically. Online refunds are only queued here;
 * the gateway request is made after the booking transaction commits.
 */
async function refundBookingPayment({ booking, customerId, subtitle = '', session = null }) {
  if (!booking || booking.refunded || !booking.paid) return { refunded: false };
  const method = booking.paymentMethod || 'after';
  const amount = Number(booking.amount) || 0;
  const key = `booking:${booking.code}:refund`;
  if (!amount || amount <= 0) return { refunded: false };

  if (method === 'wallet') {
    await applyLedgerEntry({
      userId: customerId,
      delta: amount,
      key,
      title: 'Booking refund',
      subtitle,
      kind: 'booking_refund',
      method: 'wallet',
      reference: booking.code,
      allowNegative: true,
      session,
    });
  } else if (method === 'online') {
    booking.paymentStatus = 'refund_pending';
    return { refunded: false, pending: true, method, amount };
  } else {
    return { refunded: false };
  }

  booking.refunded = true;
  booking.paymentStatus = 'refunded';
  return { refunded: true, method, amount };
}

/**
 * Settles creator earnings + platform fee when a booking is completed.
 *
 * - Wallet/online bookings: the platform already collected the base price, so
 *   the creator is credited the gross base price and debited the configured
 *   platform fee (net balance increase = base minus fee).
 * - Pay-after (cash) bookings: the creator already collected the full base
 *   price from the business, so only the platform fee is debited from the
 *   creator wallet. The wallet is allowed to go negative.
 * - Legacy bookings (pricingVersion !== 2) keep their original full-payout
 *   rule without a platform fee.
 */
async function settleBookingOnCompletion({ booking, creatorId, session = null }) {
  const money = getBookingMoney(booking);
  const isV2 = money.pricingVersion === 2;
  const code = booking.code;
  const method = booking.paymentMethod || 'after';
  const base = money.basePrice;
  const fee = isV2 ? money.platformFee : 0;
  const feePercent = isV2 ? money.feePercent : 0;
  const feePercentLabel = formatFeePercent(feePercent);
  const net = isV2 ? Math.max(0, base - fee) : base;
  if (booking.earningCredited) {
    const user = await withSession(User.findById(creatorId), session);
    return {
      alreadySettled: true,
      fee,
      feePercent,
      net,
      gross: base,
      method,
      creatorBalance: user ? user.walletBalance : null,
    };
  }
  let creatorBalance = null;

  if (!isV2) {
    // Legacy pricing (old customer convenience fee): keep the original payout.
    const result = await applyLedgerEntry({
      userId: creatorId,
      delta: base,
      key: `booking:${code}:payout`,
      title: 'Booking payout',
      subtitle: `${booking.businessName} · Shoot + Reel Post`,
      kind: 'booking_payout',
      method: method === 'online' ? 'online' : method === 'wallet' ? 'wallet' : 'after',
      reference: code,
      session,
    });
    creatorBalance = result.user ? result.user.walletBalance : null;
  } else if (method === 'after') {
    // Cash collected directly by creator: only deduct the platform fee.
    if (fee > 0) {
      const result = await applyLedgerEntry({
        userId: creatorId,
        delta: -fee,
        key: `booking:${code}:platform_fee`,
        title: `Platform fee (${feePercentLabel}%)`,
        subtitle: `${booking.businessName} · Cash booking`,
        kind: 'platform_fee',
        method: 'cash',
        reference: code,
        allowNegative: true,
        session,
      });
      creatorBalance = result.user ? result.user.walletBalance : null;
    }
    booking.cashCollected = true;
    booking.paid = true;
    booking.paymentStatus = 'paid';
    booking.paidAt = booking.paidAt || new Date();
    booking.paymentReference = booking.paymentReference || 'CASH';
  } else {
    // Wallet/online: credit gross payout, then debit the booking's platform fee.
    const payout = await applyLedgerEntry({
      userId: creatorId,
      delta: base,
      key: `booking:${code}:payout`,
      title: 'Booking payout',
      subtitle: `${booking.businessName} · ${method === 'wallet' ? 'Wallet' : 'Online'} payment`,
      kind: 'booking_payout',
      method,
      reference: code,
      session,
    });
    creatorBalance = payout.user ? payout.user.walletBalance : null;

    if (fee > 0) {
      const feeResult = await applyLedgerEntry({
        userId: creatorId,
        delta: -fee,
        key: `booking:${code}:platform_fee`,
        title: `Platform fee (${feePercentLabel}%)`,
        subtitle: `${booking.businessName} · Platform fee`,
        kind: 'platform_fee',
        method,
        reference: code,
        allowNegative: true,
        session,
      });
      creatorBalance = feeResult.user ? feeResult.user.walletBalance : null;
    }

    if (!booking.paid) {
      booking.paid = true;
      booking.paymentStatus = 'paid';
      booking.paidAt = booking.paidAt || new Date();
    }
  }

  if (isV2) {
    booking.platformFee = fee;
    booking.creatorEarning = net;
    // Keep this booking's original fee snapshot (not the current .env value).
    booking.feeRate = money.feeRate;
  } else if (booking.creatorEarning === undefined) {
    booking.creatorEarning = base;
  }
  booking.earningCredited = true;
  booking.settledAt = new Date();

  return {
    alreadySettled: false,
    gross: base,
    fee,
    feePercent,
    net,
    method,
    creatorBalance,
  };
}

module.exports = {
  withAtomicTransaction,
  withSession,
  recordExternalLedgerEntry,
  applyLedgerEntry,
  refundBookingPayment,
  settleBookingOnCompletion,
};
