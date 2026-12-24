/**
 * Completion OTP helpers: customers share a 4-digit OTP with the creator only
 * after the shoot and reel are delivered.
 */
const crypto = require('crypto');

function generateOtp() {
  return String(crypto.randomInt(1000, 10000));
}

module.exports = { generateOtp };
