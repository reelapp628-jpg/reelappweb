/**
 * Small server-only Razorpay REST client. No gateway secret is exposed to apps.
 */
const crypto = require('crypto');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');

function isPaymentConfigured() {
  return Boolean(env.razorpay.keyId && env.razorpay.keySecret);
}

function isPaymentWebhookConfigured() {
  return Boolean(env.razorpay.webhookSecret);
}

function isPayoutConfigured() {
  return Boolean(
    env.razorpayX.keyId &&
      env.razorpayX.keySecret &&
      env.razorpayX.accountNumber &&
      env.razorpayX.webhookSecret,
  );
}

function assertPaymentConfigured() {
  if (!isPaymentConfigured() || !isPaymentWebhookConfigured()) {
    throw new ApiError(503, 'Online payments are temporarily unavailable.');
  }
}

function assertPayoutConfigured() {
  if (!isPayoutConfigured()) {
    throw new ApiError(503, 'Creator payouts are temporarily unavailable.');
  }
}

async function request(config, endpoint, { method = 'GET', body, headers = {} } = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  const authorization = Buffer.from(`${config.keyId}:${config.keySecret}`).toString('base64');

  try {
    const response = await fetch(`https://api.razorpay.com${endpoint}`, {
      method,
      headers: {
        Authorization: `Basic ${authorization}`,
        Accept: 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    const text = await response.text();
    let payload;
    try {
      payload = text ? JSON.parse(text) : {};
    } catch {
      payload = {};
    }

    if (!response.ok) {
      const providerMessage =
        payload?.error?.description || payload?.error?.reason || 'Razorpay request failed.';
      const error = new ApiError(
        response.status >= 500 ? 502 : response.status === 409 ? 409 : 400,
        response.status >= 500
          ? 'Payment provider is temporarily unavailable. The request status will be reconciled.'
          : providerMessage,
      );
      error.providerStatus = response.status;
      error.providerCode = payload?.error?.code || '';
      error.uncertain = response.status >= 500 || response.status === 409;
      throw error;
    }
    return payload;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    const wrapped = new ApiError(
      502,
      'Could not confirm the payment provider response. The request status will be reconciled.',
    );
    wrapped.uncertain = true;
    wrapped.cause = error;
    throw wrapped;
  } finally {
    clearTimeout(timeout);
  }
}

function createOrder({ amount, receipt, purpose, userId, bookingCode = '' }) {
  assertPaymentConfigured();
  return request(env.razorpay, '/v1/orders', {
    method: 'POST',
    body: {
      amount: Math.round(amount * 100),
      currency: 'INR',
      receipt: String(receipt).slice(0, 40),
      partial_payment: false,
      notes: {
        creatorbook_purpose: purpose,
        creatorbook_user: String(userId),
        ...(bookingCode ? { creatorbook_booking: String(bookingCode) } : {}),
      },
    },
  });
}

function fetchPayment(paymentId) {
  assertPaymentConfigured();
  return request(env.razorpay, `/v1/payments/${encodeURIComponent(paymentId)}`);
}

function capturePayment(paymentId, amount) {
  assertPaymentConfigured();
  return request(env.razorpay, `/v1/payments/${encodeURIComponent(paymentId)}/capture`, {
    method: 'POST',
    body: { amount: Math.round(amount * 100), currency: 'INR' },
  });
}

function createRefund({ paymentId, amount, receipt, idempotencyKey, bookingCode }) {
  assertPaymentConfigured();
  return request(env.razorpay, `/v1/payments/${encodeURIComponent(paymentId)}/refund`, {
    method: 'POST',
    headers: { 'X-Refund-Idempotency': idempotencyKey },
    body: {
      amount: Math.round(amount * 100),
      speed: 'normal',
      receipt,
      notes: { creatorbook_booking: bookingCode },
    },
  });
}

async function createPayout({
  amount,
  upi,
  name,
  email,
  phone,
  referenceId,
  idempotencyKey,
  contactId,
  fundAccountId,
  onContactCreated,
  onFundAccountCreated,
}) {
  assertPayoutConfigured();

  // RazorpayX payouts require an existing contact and fund account. These
  // records are non-money objects; stable references let retries safely
  // recreate them if the provider response was lost.
  let resolvedContactId = contactId;
  if (!resolvedContactId) {
    const contact = await request(env.razorpayX, '/v1/contacts', {
      method: 'POST',
      body: {
        name,
        email,
        ...(phone ? { contact: phone.replace(/\D/g, '').slice(-10) } : {}),
        type: 'vendor',
        reference_id: `CBU-${String(referenceId).slice(0, 35)}`,
      },
    });
    if (!contact?.id) throw new ApiError(502, 'RazorpayX did not confirm the payout contact.');
    resolvedContactId = contact.id;
    await onContactCreated?.(resolvedContactId);
  }

  let resolvedFundAccountId = fundAccountId;
  if (!resolvedFundAccountId) {
    const fundAccount = await request(env.razorpayX, '/v1/fund_accounts', {
      method: 'POST',
      body: {
        contact_id: resolvedContactId,
        account_type: 'vpa',
        vpa: { address: upi },
      },
    });
    if (!fundAccount?.id) throw new ApiError(502, 'RazorpayX did not confirm the payout UPI account.');
    resolvedFundAccountId = fundAccount.id;
    await onFundAccountCreated?.(resolvedFundAccountId);
  }

  return request(env.razorpayX, '/v1/payouts', {
    method: 'POST',
    headers: { 'X-Payout-Idempotency': idempotencyKey },
    body: {
      account_number: env.razorpayX.accountNumber,
      amount: Math.round(amount * 100),
      currency: 'INR',
      mode: 'UPI',
      purpose: 'payout',
      queue_if_low_balance: true,
      reference_id: referenceId,
      narration: 'CreatorBook payout',
      fund_account_id: resolvedFundAccountId,
    },
  });
}

function safeHexEqual(actual, expected) {
  if (typeof actual !== 'string' || typeof expected !== 'string') return false;
  if (!/^[a-f0-9]{64}$/i.test(actual) || !/^[a-f0-9]{64}$/i.test(expected)) return false;
  const actualBuffer = Buffer.from(actual, 'hex');
  const expectedBuffer = Buffer.from(expected, 'hex');
  return actualBuffer.length === expectedBuffer.length && crypto.timingSafeEqual(actualBuffer, expectedBuffer);
}

function verifyPaymentSignature(orderId, paymentId, signature) {
  if (!env.razorpay.keySecret || !orderId || !paymentId) return false;
  const expected = crypto
    .createHmac('sha256', env.razorpay.keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  return safeHexEqual(signature, expected);
}

function verifyWebhookSignature(rawBody, signature, secret) {
  if (!Buffer.isBuffer(rawBody) || !secret || typeof signature !== 'string') return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  return safeHexEqual(signature, expected);
}

module.exports = {
  isPaymentConfigured,
  isPaymentWebhookConfigured,
  isPayoutConfigured,
  assertPaymentConfigured,
  assertPayoutConfigured,
  createOrder,
  fetchPayment,
  capturePayment,
  createRefund,
  createPayout,
  verifyPaymentSignature,
  verifyWebhookSignature,
};
