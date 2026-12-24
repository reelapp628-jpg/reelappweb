const test = require('node:test');
const assert = require('node:assert/strict');

const Review = require('../src/models/Review');
const { createReviewSchema } = require('../src/validators/review.validator');

test('booking reviews have an optional sparse unique booking index', () => {
  const bookingIndex = Review.schema.indexes().find(([fields]) => fields.bookingCode === 1);

  assert.equal(bookingIndex?.[1]?.unique, true);
  assert.equal(bookingIndex?.[1]?.sparse, true);
  assert.equal(new Review().bookingCode, undefined);
});

test('a review requires a valid booking ID and a 1–5 star rating', () => {
  const valid = createReviewSchema.safeParse({
    bookingId: 'CBABCDEF',
    rating: '5',
    text: 'Great experience',
  });
  const missingBooking = createReviewSchema.safeParse({
    rating: 5,
    text: 'Great experience',
  });
  const invalidRating = createReviewSchema.safeParse({
    bookingId: 'CBABCDEF',
    rating: 0,
    text: 'Great experience',
  });

  assert.equal(valid.success, true);
  assert.equal(missingBooking.success, false);
  assert.equal(invalidRating.success, false);
});
