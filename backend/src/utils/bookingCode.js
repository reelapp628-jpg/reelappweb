/**
 * Generates unique booking codes like CB2612201234.
 */
const crypto = require('crypto');
const Booking = require('../models/Booking');

function randomCode() {
  const now = new Date();
  const year = String(now.getFullYear()).slice(2);
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const suffix = crypto.randomInt(1000, 10000);
  return `CB${year}${month}${day}${suffix}`;
}

async function createBookingCode() {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const code = randomCode();
    const exists = await Booking.exists({ code });
    if (!exists) return code;
  }
  return `CB${Date.now().toString().slice(-8)}`;
}

module.exports = { createBookingCode };
