/**
 * Settings routes (/api/v1/settings).
 */
const express = require('express');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { updateSettingsSchema } = require('../validators/settings.validator');
const { getSettings, updateSettings } = require('../controllers/settings.controller');

const router = express.Router();

router.use(protect);
router.get('/', getSettings);
router.patch('/', validate(updateSettingsSchema), updateSettings);

module.exports = router;
