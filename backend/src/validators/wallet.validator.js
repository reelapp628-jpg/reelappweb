/**
 * Zod schema for wallet top-ups and transaction listing.
 */
const { z } = require('zod');
const { page, limit, requestKey } = require('./common.validator');

const topUpSchema = z.object({
  amount: z.coerce
    .number()
    .int('Amount must be a whole number')
    .min(100, 'Minimum top-up is ₹100')
    .max(100000, 'Maximum top-up is ₹1,00,000'),
  method: z
    .enum(['upi', 'card', 'netbanking'], {
      errorMap: () => ({ message: 'Choose a valid payment method' }),
    })
    .optional()
    .default('upi'),
});

const topUpOrderSchema = topUpSchema.extend({ requestKey });
const paymentVerifySchema = z.object({
  paymentId: z.string().trim().regex(/^pay_[a-zA-Z0-9]+$/, 'Invalid Razorpay payment reference'),
  signature: z.string().trim().regex(/^[a-f0-9]{64}$/i, 'Invalid payment signature'),
});

const transactionQuerySchema = z.object({
  type: z
    .enum(['all', 'credit', 'debit'], {
      errorMap: () => ({ message: 'Choose a valid transaction filter' }),
    })
    .optional()
    .default('all'),
  page,
  limit: limit(50, 100),
});

module.exports = { topUpSchema, topUpOrderSchema, paymentVerifySchema, transactionQuerySchema };
