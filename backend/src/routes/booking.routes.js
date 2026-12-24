/**
 * Booking routes (/api/v1/bookings).
 */
const express = require('express');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const {
  createBookingSchema,
  rescheduleSchema,
  listBookingsQuerySchema,
  cancelSchema,
  paymentVerifySchema,
} = require('../validators/booking.validator');
const { bookingCodeParamSchema } = require('../validators/common.validator');
const {
  createBooking,
  listBookings,
  getBookingStats,
  getBooking,
  cancelBooking,
  rescheduleBooking,
  getBookingPaymentOrder,
  verifyBookingPayment,
} = require('../controllers/booking.controller');

const router = express.Router();

router.use(protect);

router.post('/', validate(createBookingSchema), createBooking);
router.post('/:id/payment/order', validate(bookingCodeParamSchema, 'params'), getBookingPaymentOrder);
router.post(
  '/:id/payment/verify',
  validate(bookingCodeParamSchema, 'params'),
  validate(paymentVerifySchema),
  verifyBookingPayment,
);
router.get('/', validate(listBookingsQuerySchema, 'query'), listBookings);
router.get('/stats', getBookingStats);
router.get('/:id', validate(bookingCodeParamSchema, 'params'), getBooking);
router.patch('/:id/cancel', validate(bookingCodeParamSchema, 'params'), validate(cancelSchema), cancelBooking);
router.patch(
  '/:id/reschedule',
  validate(bookingCodeParamSchema, 'params'),
  validate(rescheduleSchema),
  rescheduleBooking,
);

module.exports = router;
