/**
 * Mounts every route group under /api/v1.
 */
const express = require('express');

const router = express.Router();

router.use('/auth', require('./auth.routes'));
router.use('/creator', require('./creator.routes'));
router.use('/favorites', require('./favorite.routes'));
router.use('/bookings', require('./booking.routes'));
router.use('/threads', require('./chat.routes'));
router.use('/notifications', require('./notification.routes'));
router.use('/wallet', require('./wallet.routes'));
router.use('/payments', require('./payment.routes'));
router.use('/support', require('./support.routes'));
router.use('/settings', require('./settings.routes'));
router.use('/uploads', require('./upload.routes'));

// Catalog routes share the /api/v1 prefix (cities, categories, promotions, influencers).
router.use('/', require('./catalog.routes'));

module.exports = router;
