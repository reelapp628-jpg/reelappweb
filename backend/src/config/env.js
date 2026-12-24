/**
 * Loads environment variables from backend/.env once and exposes them as a
 * single typed config object. Nothing else in the codebase reads process.env
 * directly, so this file is the one place to see every supported setting.
 */
const path = require('path');

// Load backend/.env (variables already set in the shell take precedence).
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const port = Number(process.env.PORT || 5000);

const DEFAULT_PLATFORM_FEE_PERCENT = 10;

// Platform fee is configured in backend/.env as a percentage (0-100), e.g.
// PLATFORM_FEE_PERCENT=10. New bookings snapshot this value; existing
// bookings keep the fee rate stored when they were created.
function parsePlatformFeePercent(rawValue) {
  if (rawValue === undefined || String(rawValue).trim() === '') {
    return DEFAULT_PLATFORM_FEE_PERCENT;
  }
  const value = Number(rawValue);
  if (!Number.isFinite(value) || value < 0 || value > 100) {
    throw new Error(
      `PLATFORM_FEE_PERCENT must be a number between 0 and 100 (received "${rawValue}").`,
    );
  }
  return Math.round(value * 100) / 100;
}

const platformFeePercent = parsePlatformFeePercent(process.env.PLATFORM_FEE_PERCENT);

// Refuse to boot production without a real JWT secret.
if (nodeEnv === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set in production');
}

module.exports = {
  // Runtime
  nodeEnv,
  isProduction: nodeEnv === 'production',
  port,

  // Database - Atlas connection string in production, local MongoDB by default.
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/creatorbook',

  // Auth
  jwtSecret: process.env.JWT_SECRET || 'creatorbook-dev-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigin: process.env.CORS_ORIGIN || '*',

  // Creator platform fee percentage (0-100), configurable in .env.
  platformFeePercent,

  // Razorpay secrets are server-only. The payment key id is returned to
  // native Checkout; neither secret is ever serialized to an API response.
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || '',
    keySecret: process.env.RAZORPAY_KEY_SECRET || '',
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
  },
  razorpayX: {
    keyId: process.env.RAZORPAYX_KEY_ID || '',
    keySecret: process.env.RAZORPAYX_KEY_SECRET || '',
    accountNumber: process.env.RAZORPAYX_ACCOUNT_NUMBER || '',
    webhookSecret: process.env.RAZORPAYX_WEBHOOK_SECRET || '',
  },

  // Auth0 is optional (social login); email/password uses JWT above.
  auth0: {
    domain: process.env.AUTH0_DOMAIN || '',
    clientId: process.env.AUTH0_CLIENT_ID || '',
    clientSecret: process.env.AUTH0_CLIENT_SECRET || '',
    audience: process.env.AUTH0_AUDIENCE || '',
  },

  // Cloudinary stores all user-uploaded images and portfolio videos. Empty
  // values mean uploads are disabled and the upload routes return 503.
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    folder: (process.env.CLOUDINARY_FOLDER || 'creatorbook').replace(/^\/+|\/+$/g, '') || 'creatorbook',
  },
};
