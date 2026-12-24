/**
 * Shared Zod building blocks reused by every request validator:
 * phone numbers, URLs, UPI ids, Instagram handles, ids, dates, pagination
 * and the query/params schemas shared across routes.
 */
const { z } = require('zod');
const { CATEGORY_IDS, PROMOTION_IDS } = require('../data/catalog');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Indian mobile numbers: optional +91 / 91 / 0 prefix followed by 10 digits starting 6-9.
const PHONE_RE = /^(?:\+?91|0)?[6-9]\d{9}$/;
const UPI_RE = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9.-]{1,63}$/;
const HANDLE_RE = /^@?[a-zA-Z0-9._]{2,40}$/;
const INFLUENCER_ID_RE = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,59}$/;
const BOOKING_CODE_RE = /^CB[A-Z0-9]{6,20}$/;
const OBJECT_ID_RE = /^[a-f0-9]{24}$/i;
const REQUEST_KEY_RE = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

/** True only for absolute http(s) URLs with a hostname. */
function isValidHttpUrl(value) {
  try {
    const url = new URL(value);
    return (url.protocol === 'http:' || url.protocol === 'https:') && Boolean(url.hostname);
  } catch {
    return false;
  }
}

/** True only for a real calendar date in YYYY-MM-DD format. */
function isValidIsoDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/** Treats empty query-string values as "not provided". */
const emptyToUndefined = (value) =>
  value === '' || value === undefined || value === null ? undefined : value;

const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(160, 'Email is too long')
  .regex(EMAIL_RE, 'Enter a valid email address');

function password(minLength = 8) {
  return z
    .string()
    .min(minLength, `Password must be at least ${minLength} characters`)
    .max(72, 'Password is too long');
}

const phone = z
  .string()
  .trim()
  .max(20, 'Phone number is too long')
  .refine(
    (value) => PHONE_RE.test(value.replace(/[\s-]/g, '')),
    'Enter a valid 10-digit mobile number',
  );

const optionalPhone = z
  .string()
  .trim()
  .max(20, 'Phone number is too long')
  .refine(
    (value) => value === '' || PHONE_RE.test(value.replace(/[\s-]/g, '')),
    'Enter a valid 10-digit mobile number',
  )
  .optional()
  .default('');

const upi = z
  .string()
  .trim()
  .regex(UPI_RE, 'Enter a valid UPI ID (for example name@bank)');

const optionalUpi = z
  .string()
  .trim()
  .max(80, 'UPI ID is too long')
  .refine(
    (value) => value === '' || UPI_RE.test(value),
    'Enter a valid UPI ID (for example name@bank)',
  )
  .optional()
  .default('');

const handle = z
  .string()
  .trim()
  .min(2, 'Enter your Instagram handle')
  .max(41, 'Instagram handle is too long')
  .regex(HANDLE_RE, 'Use 2-40 letters, numbers, dots or underscores');

const httpUrl = z
  .string()
  .trim()
  .max(500, 'URL is too long')
  .refine(isValidHttpUrl, 'Enter a valid http(s) URL');

const optionalHttpUrl = z
  .string()
  .trim()
  .max(500, 'URL is too long')
  .refine((value) => value === '' || isValidHttpUrl(value), 'Enter a valid http(s) URL')
  .optional()
  .default('');

const influencerId = z
  .string()
  .trim()
  .regex(INFLUENCER_ID_RE, 'Choose a valid creator');

const bookingCode = z
  .string()
  .trim()
  .regex(BOOKING_CODE_RE, 'Invalid booking reference');

const objectId = z
  .string()
  .trim()
  .regex(OBJECT_ID_RE, 'Invalid identifier');
const requestKey = z
  .string()
  .trim()
  .regex(REQUEST_KEY_RE, 'Payment request key must be a UUID');

const categoryId = z.enum(CATEGORY_IDS, {
  errorMap: () => ({ message: 'Choose a valid category' }),
});

const promotionId = z.enum(PROMOTION_IDS, {
  errorMap: () => ({ message: 'Choose a valid promotion package' }),
});

const isoDate = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must use YYYY-MM-DD format')
  .refine(isValidIsoDate, 'Choose a valid date');

const page = z.preprocess(
  emptyToUndefined,
  z.coerce
    .number()
    .int('Page must be a whole number')
    .min(1, 'Page must be at least 1')
    .optional()
    .default(1),
);

function limit(defaultLimit = 20, maxLimit = 50) {
  return z.preprocess(
    emptyToUndefined,
    z.coerce
      .number()
      .int('Limit must be a whole number')
      .min(1, 'Limit must be at least 1')
      .max(maxLimit, `Limit cannot be more than ${maxLimit}`)
      .optional()
      .default(defaultLimit),
  );
}

function paginationQuery(defaultLimit = 20, maxLimit = 50) {
  return z.object({
    page,
    limit: limit(defaultLimit, maxLimit),
  });
}

// ---- Route params ----

const idParamSchema = z.object({ id: objectId });
const influencerParamSchema = z.object({ id: influencerId });
const influencerIdParamSchema = z.object({ influencerId });
const bookingCodeParamSchema = z.object({ id: bookingCode });

// ---- Shared query schemas ----

const influencersQuerySchema = z
  .object({
    search: z.string().trim().max(100, 'Search is too long').optional().default(''),
    category: z.union([z.literal('all'), categoryId]).optional().default('all'),
    city: z.string().trim().max(60, 'City name is too long').optional().default('All'),
    gender: z.enum(['Female', 'Male', 'All']).optional().default('All'),
    rating: z.preprocess(
      emptyToUndefined,
      z.coerce
        .number()
        .min(0, 'Rating must be between 0 and 5')
        .max(5, 'Rating must be between 0 and 5')
        .optional(),
    ),
    price: z.preprocess(
      emptyToUndefined,
      z.enum(['under1500', '1500to2500', 'above2500']).optional(),
    ),
    minPrice: z.preprocess(
      emptyToUndefined,
      z.coerce.number().min(0, 'Minimum price cannot be negative').max(1000000).optional(),
    ),
    maxPrice: z.preprocess(
      emptyToUndefined,
      z.coerce.number().min(0, 'Maximum price cannot be negative').max(1000000).optional(),
    ),
    sort: z
      .enum(['popular', 'priceLow', 'priceHigh', 'followers', 'rating', 'newest'])
      .optional()
      .default('popular'),
    page,
    limit: limit(20, 50),
  })
  .refine(
    (value) =>
      value.minPrice === undefined ||
      value.maxPrice === undefined ||
      value.minPrice <= value.maxPrice,
    { message: 'Maximum price must be greater than or equal to minimum price', path: ['maxPrice'] },
  );

const reviewsQuerySchema = paginationQuery(10, 50);

const supportQuerySchema = z.object({
  audience: z.enum(['business', 'creator']).optional().default('business'),
});

const notificationsQuerySchema = z.object({
  unreadOnly: z.enum(['true', 'false']).optional().default('false'),
  page,
  limit: limit(30, 100),
});

const creatorEarningsQuerySchema = paginationQuery(30, 100);

// ---- Upload schemas ----

const uploadImageQuerySchema = z.object({
  kind: z.enum(['avatar', 'cover', 'portfolio', 'general']).optional().default('general'),
});

const uploadVideoQuerySchema = z.object({
  kind: z.enum(['portfolio', 'general']).optional().default('portfolio'),
});

const deleteMediaSchema = z
  .object({
    publicId: z.string().trim().max(300, 'publicId is too long').optional(),
    url: z.string().trim().max(600, 'URL is too long').optional(),
    type: z.enum(['image', 'video']).optional(),
    resourceType: z.enum(['image', 'video']).optional(),
  })
  .refine((value) => Boolean(value.publicId || value.url), {
    message: 'Provide the publicId or url of the media to delete',
    path: ['publicId'],
  });

module.exports = {
  EMAIL_RE,
  PHONE_RE,
  UPI_RE,
  HANDLE_RE,
  INFLUENCER_ID_RE,
  BOOKING_CODE_RE,
  OBJECT_ID_RE,
  REQUEST_KEY_RE,
  isValidHttpUrl,
  isValidIsoDate,
  emptyToUndefined,
  email,
  password,
  phone,
  optionalPhone,
  upi,
  optionalUpi,
  handle,
  httpUrl,
  optionalHttpUrl,
  influencerId,
  bookingCode,
  objectId,
  requestKey,
  categoryId,
  promotionId,
  isoDate,
  page,
  limit,
  paginationQuery,
  idParamSchema,
  influencerParamSchema,
  influencerIdParamSchema,
  bookingCodeParamSchema,
  influencersQuerySchema,
  reviewsQuerySchema,
  supportQuerySchema,
  notificationsQuerySchema,
  creatorEarningsQuerySchema,
  uploadImageQuerySchema,
  uploadVideoQuerySchema,
  deleteMediaSchema,
};
