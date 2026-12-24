/**
 * Zod schema for creating a review.
 */
const { z } = require('zod');
const { BOOKING_CODE_RE } = require('./common.validator');

const createReviewSchema = z.object({
  bookingId: z.string().trim().regex(BOOKING_CODE_RE, 'Invalid booking ID'),
  rating: z.coerce
    .number()
    .int('Rating must be a whole number')
    .min(1, 'Choose a rating between 1 and 5')
    .max(5, 'Choose a rating between 1 and 5'),
  text: z.string().trim().min(3, 'Write a short review').max(800, 'Review is too long'),
});

module.exports = { createReviewSchema };
