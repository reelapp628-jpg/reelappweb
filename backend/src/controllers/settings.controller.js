/**
 * User settings endpoints: read and update notification/theme/language preferences.
 */
const asyncHandler = require('../utils/asyncHandler');
const { toUser } = require('../utils/serializers');

const getSettings = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: {
      settings: toUser(req.user).settings,
      theme: req.user.settings.theme,
      language: req.user.settings.language,
    },
  });
});

const updateSettings = asyncHandler(async (req, res) => {
  req.user.settings = { ...req.user.settings.toObject(), ...req.body };
  await req.user.save();

  res.json({
    success: true,
    message: 'Settings updated',
    data: {
      settings: toUser(req.user).settings,
      theme: req.user.settings.theme,
      language: req.user.settings.language,
    },
  });
});

module.exports = { getSettings, updateSettings };
