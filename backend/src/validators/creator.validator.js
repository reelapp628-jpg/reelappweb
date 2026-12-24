/**
 * Zod schemas for creator signup, profile update (including portfolio media URLs),
 * availability, booking requests and withdrawals.
 */
const { z } = require('zod');
const {
  email,
  password,
  phone,
  handle,
  httpUrl,
  optionalHttpUrl,
  optionalUpi,
  requestKey,
  categoryId,
  page,
  limit,
} = require('./common.validator');

const city = z.string().trim().min(2, 'Enter your city').max(60, 'City name is too long');
const state = z.string().trim().min(2, 'Enter your state').max(60, 'State name is too long');
const price = z.coerce
  .number()
  .int('Price must be a whole number')
  .min(500, 'Starting price must be at least ₹500')
  .max(200000, 'Starting price is too high');
const audienceMetric = z.coerce
  .number()
  .int('Enter a whole number')
  .min(0, 'Value cannot be negative')
  .max(1000000000, 'Value is too high');
const categoryIds = z
  .array(categoryId)
  .min(1, 'Choose at least one category')
  .max(5, 'Choose up to 5 categories')
  .refine((ids) => new Set(ids).size === ids.length, 'Choose each category only once');

const createCreatorSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name').max(80, 'Name is too long'),
  email,
  password: password(8),
  phone,
  handle,
  followersCount: audienceMetric,
  avgViews: audienceMetric,
  state,
  city,
  categoryIds,
  price,
  gender: z.enum(['Female', 'Male'], {
    errorMap: () => ({ message: 'Choose Female or Male' }),
  }).optional().default('Female'),
  about: z.string().trim().max(400, 'Bio is too long').optional().default(''),
});

const updateCreatorSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter your full name').max(80, 'Name is too long'),
    handle,
    state,
    city,
    categoryIds,
    price,
    gender: z.enum(['Female', 'Male'], {
      errorMap: () => ({ message: 'Choose Female or Male' }),
    }),
    about: z.string().trim().max(400, 'Bio is too long'),
    languages: z
      .array(z.string().trim().min(2, 'Language name is too short').max(30, 'Language name is too long'))
      .max(6, 'Choose up to 6 languages'),
    image: optionalHttpUrl,
    cover: optionalHttpUrl,
    portfolio: z.array(httpUrl).max(12, 'Add up to 12 portfolio items'),
    online: z.boolean(),
    responseTime: z.string().trim().min(2, 'Response time is too short').max(60, 'Response time is too long'),
    payoutUpi: optionalUpi,
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Provide at least one field to update',
  });

const availabilitySchema = z.object({
  online: z.boolean({ required_error: 'Choose online or paused' }),
});

const declineSchema = z.object({
  reason: z.string().trim().max(300, 'Reason is too long').optional().default(''),
});

const completeSchema = z.object({
  reelUrl: httpUrl,
  otp: z
    .string()
    .trim()
    .regex(/^\d{4}$/, 'Enter the 4-digit OTP shared by the customer'),
  // Required only for pay-after (cash) bookings: creator confirms the cash was
  // collected from the business before the platform fee is debited.
  cashCollected: z.boolean().optional().default(false),
});

const withdrawSchema = z.object({
  amount: z.coerce
    .number()
    .int('Amount must be a whole number')
    .min(500, 'Minimum withdrawal is ₹500')
    .max(200000, 'Withdrawal amount is too high'),
  upi: optionalUpi,
  requestKey,
});

const requestQuerySchema = z.object({
  status: z
    .enum(['pending', 'accepted', 'history', 'all'], {
      errorMap: () => ({ message: 'Choose a valid request filter' }),
    })
    .optional()
    .default('pending'),
  page,
  limit: limit(20, 50),
});

module.exports = {
  createCreatorSchema,
  updateCreatorSchema,
  availabilitySchema,
  declineSchema,
  completeSchema,
  withdrawSchema,
  requestQuerySchema,
};
