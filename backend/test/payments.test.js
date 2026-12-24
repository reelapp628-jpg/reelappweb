const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');

process.env.RAZORPAY_KEY_SECRET = 'creatorbook-test-key';
process.env.RAZORPAY_WEBHOOK_SECRET = 'creatorbook-test-webhook';
process.env.NODE_ENV = 'test';

const razorpay = require('../src/services/razorpay.service');
const PaymentIntent = require('../src/models/PaymentIntent');
const PayoutRequest = require('../src/models/PayoutRequest');
const app = require('../src/app');

function hmac(secret, value) {
  return crypto.createHmac('sha256', secret).update(value).digest('hex');
}

test('payment callback signature binds the stored order ID and payment ID', () => {
  const signature = hmac('creatorbook-test-key', 'order_test_123|pay_test_456');

  assert.equal(razorpay.verifyPaymentSignature('order_test_123', 'pay_test_456', signature), true);
  assert.equal(razorpay.verifyPaymentSignature('order_other', 'pay_test_456', signature), false);
  assert.equal(razorpay.verifyPaymentSignature('order_test_123', 'pay_other', signature), false);
  assert.equal(razorpay.verifyPaymentSignature('order_test_123', 'pay_test_456', 'bad'), false);
});

test('webhook signatures validate exact raw bytes, not parsed JSON', () => {
  const rawBody = Buffer.from('{"event":"payment.captured","payload":{}}');
  const signature = hmac('creatorbook-test-webhook', rawBody);

  assert.equal(
    razorpay.verifyWebhookSignature(rawBody, signature, 'creatorbook-test-webhook'),
    true,
  );
  assert.equal(
    razorpay.verifyWebhookSignature(
      Buffer.from('{"event": "payment.captured", "payload": {}}'),
      signature,
      'creatorbook-test-webhook',
    ),
    false,
  );
  assert.equal(razorpay.verifyWebhookSignature({}, signature, 'creatorbook-test-webhook'), false);
});

test('payment and payout provider IDs are optional sparse unique values', () => {
  const paymentIndex = PaymentIntent.schema.indexes().find(([fields]) => fields.paymentId === 1);
  const payoutIndex = PayoutRequest.schema.indexes().find(([fields]) => fields.payoutId === 1);

  assert.equal(paymentIndex?.[1]?.unique, true);
  assert.equal(paymentIndex?.[1]?.sparse, true);
  assert.equal(payoutIndex?.[1]?.unique, true);
  assert.equal(payoutIndex?.[1]?.sparse, true);
  assert.equal(new PaymentIntent().paymentId, undefined);
  assert.equal(new PayoutRequest().payoutId, undefined);
});

test('Razorpay webhook route validates the exact body captured by Express', async () => {
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();

  try {
    const rawBody = '{"event":"test.ignored","payload":{}}';
    const response = await fetch(`http://127.0.0.1:${port}/api/v1/payments/razorpay/webhook`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-razorpay-signature': hmac('creatorbook-test-webhook', rawBody),
      },
      body: rawBody,
    });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { success: true, received: true });

    const invalid = await fetch(`http://127.0.0.1:${port}/api/v1/payments/razorpay/webhook`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-razorpay-signature': hmac('creatorbook-test-webhook', `${rawBody} `),
      },
      body: rawBody,
    });
    assert.equal(invalid.status, 400);
  } finally {
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
});
