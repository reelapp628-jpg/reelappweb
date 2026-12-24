/**
 * Zod schemas for booking endpoints.
 */
const { z } = require('zod');
const { TIME_SLOTS } = require('../utils/pricing');
const { influencerId, promotionId, isoDate, phone, page, limit, requestKey } = require('./common.validator');

const time = z.enum(TIME_SLOTS, {
  errorMap: () => ({ message: 'Choose a valid time slot' }),
});

const createBookingSchema = z.object({
  influencerId,
  promotionId: promotionId.optional().default('reel'),
  date: isoDate,
  time,
  businessName: z.string().trim().min(2, 'Enter your business name').max(120, 'Business name is too long'),
  phone,
  address: z.string().trim().min(8, 'Enter the complete business address').max(300, 'Address is too long'),
  city: z.string().trim().min(2, 'Enter your city').max(60, 'City name is too long'),
  area: z.string().trim().max(80, 'Area name is too long').optional().default(''),
  instructions: z.string().trim().max(600, 'Instructions are too long').optional().default(''),
  paymentMethod: z
    .enum(['after', 'wallet', 'online'], {
      errorMap: () => ({ message: 'Choose a valid payment method' }),
    })
    .optional()
    .default('after'),
  requestKey: requestKey.optional(),
}).superRefine((value, context) => {
  if (value.paymentMethod === 'online' && !value.requestKey) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['requestKey'],
      message: 'A unique payment request key is required for online bookings',
    });
  }
});

const rescheduleSchema = z.object({ date: isoDate, time });

const listBookingsQuerySchema = z.object({
  status: z
    .enum(['upcoming', 'completed', 'cancelled', 'all'], {
      errorMap: () => ({ message: 'Choose a valid booking filter' }),
    })
    .optional()
    .default('all'),
  page,
  limit: limit(20, 50),
});

const cancelSchema = z.object({
  reason: z.string().trim().max(300, 'Reason is too long').optional().default(''),
});

module.exports = {
  createBookingSchema,
  rescheduleSchema,
  listBookingsQuerySchema,
  cancelSchema,
  paymentVerifySchema: require('./wallet.validator').paymentVerifySchema,
};
