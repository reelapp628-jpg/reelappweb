/**
 * Public payment capabilities and Razorpay-signed webhook ingress.
 */
const express = require('express');
const { getCapabilities, handleRazorpayWebhook } = require('../controllers/payment.controller');

const router = express.Router();

router.get('/capabilities', getCapabilities);
router.post('/razorpay/webhook', handleRazorpayWebhook);

module.exports = router;
