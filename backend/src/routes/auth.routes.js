/**
 * Auth routes (/api/v1/auth): signup, login, me, password change, account deletion, logout.
 */
const express = require('express');
const rateLimit = require('express-rate-limit');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const {
  signupSchema,
  loginSchema,
  googleLoginSchema,
  updateProfileSchema,
  changePasswordSchema,
  deleteAccountSchema,
} = require('../validators/auth.validator');
const {
  signup,
  login,
  googleLogin,
  me,
  updateMe,
  changePassword,
  deleteMe,
  logout,
} = require('../controllers/auth.controller');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many attempts. Please try again in a few minutes.' },
});

router.post('/signup', authLimiter, validate(signupSchema), signup);
router.post('/login', authLimiter, validate(loginSchema), login);
router.post('/google', authLimiter, validate(googleLoginSchema), googleLogin);

router.get('/me', protect, me);
router.patch('/me', protect, validate(updateProfileSchema), updateMe);
router.post('/change-password', protect, validate(changePasswordSchema), changePassword);
router.delete('/me', protect, validate(deleteAccountSchema), deleteMe);
router.post('/logout', protect, logout);

module.exports = router;
