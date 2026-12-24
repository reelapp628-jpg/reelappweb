/**
 * Creator routes (/api/v1/creator): public signup + protected profile, dashboard,
 * requests, earnings and chat.
 */
const express = require('express');
const rateLimit = require('express-rate-limit');
const { protect, protectCreator } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const {
  createCreatorSchema,
  updateCreatorSchema,
  availabilitySchema,
  declineSchema,
  completeSchema,
  withdrawSchema,
  requestQuerySchema,
} = require('../validators/creator.validator');
const { sendMessageSchema } = require('../validators/chat.validator');
const {
  bookingCodeParamSchema,
  idParamSchema,
  creatorEarningsQuerySchema,
} = require('../validators/common.validator');
const controller = require('../controllers/creator.controller');

const router = express.Router();

// Public onboarding (rate-limited like business signup to stop abuse).
const creatorSignupLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many attempts. Please try again in a few minutes.' },
});

router.post('/signup', creatorSignupLimiter, validate(createCreatorSchema), controller.signup);

// Everything below requires a creator account
router.use(protect, protectCreator);

router.get('/profile', controller.getProfile);
router.patch('/profile', validate(updateCreatorSchema), controller.updateProfile);
router.patch('/availability', validate(availabilitySchema), controller.setAvailability);

router.get('/dashboard', controller.getDashboard);
router.get('/counts', controller.getCounts);

router.get('/requests', validate(requestQuerySchema, 'query'), controller.listRequests);
router.get('/requests/:id', validate(bookingCodeParamSchema, 'params'), controller.getRequest);
router.patch('/requests/:id/accept', validate(bookingCodeParamSchema, 'params'), controller.acceptRequest);
router.patch(
  '/requests/:id/decline',
  validate(bookingCodeParamSchema, 'params'),
  validate(declineSchema),
  controller.declineRequest,
);

router.patch(
  '/bookings/:id/complete',
  validate(bookingCodeParamSchema, 'params'),
  validate(completeSchema),
  controller.completeBooking,
);

router.get('/earnings', validate(creatorEarningsQuerySchema, 'query'), controller.getEarnings);
router.post('/earnings/withdraw', validate(withdrawSchema), controller.withdrawEarnings);

router.get('/threads', controller.listThreads);
router.get('/threads/:id', validate(idParamSchema, 'params'), controller.getThread);
router.post(
  '/threads/:id/messages',
  validate(idParamSchema, 'params'),
  validate(sendMessageSchema),
  controller.sendMessage,
);
router.patch('/threads/:id/read', validate(idParamSchema, 'params'), controller.markThreadRead);

module.exports = router;
