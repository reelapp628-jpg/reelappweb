/**
 * Wallet routes (/api/v1/wallet).
 */
const express = require('express');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const {
  topUpSchema,
  topUpOrderSchema,
  paymentVerifySchema,
  transactionQuerySchema,
} = require('../validators/wallet.validator');
const { idParamSchema } = require('../validators/common.validator');
const { getWallet } = require('../controllers/wallet.controller');
const {
  createTopUpOrder,
  verifyTopUp,
  legacyTopUp,
} = require('../controllers/payment.controller');

const router = express.Router();

router.use(protect);

router.get('/', validate(transactionQuerySchema, 'query'), getWallet);
router.post('/topup/orders', validate(topUpOrderSchema), createTopUpOrder);
router.post(
  '/topup/:id/verify',
  validate(idParamSchema, 'params'),
  validate(paymentVerifySchema),
  verifyTopUp,
);
router.post('/topup', validate(topUpSchema), legacyTopUp);

module.exports = router;
