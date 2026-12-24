/**
 * Pricing constants and booking price calculation.
 *
 * CreatorBook charges the creator a configurable platform fee (from
 * PLATFORM_FEE_PERCENT in backend/.env, default 10%) on every completed
 * booking. The customer pays the creator's listed package price (no extra
 * customer fee); the creator keeps the base price minus the platform fee.
 * Each new booking snapshots its fee rate so later .env changes never rewrite
 * existing bookings.
 */
const { platformFeePercent } = require('../config/env');

const PLATFORM_FEE_PERCENT = platformFeePercent;
const PLATFORM_FEE_RATE = PLATFORM_FEE_PERCENT / 100;

const TIME_SLOTS = ['10:00 AM', '11:00 AM', '12:00 PM', '02:00 PM', '04:00 PM', '06:00 PM'];

const AVAILABLE_TIME_SLOTS = ['10:00 AM', '12:00 PM', '02:00 PM', '06:00 PM'];

function roundFeePercent(value) {
  const numeric = Number(value) || 0;
  return Math.round(numeric * 100) / 100;
}

function formatFeePercent(value) {
  return String(roundFeePercent(value));
}

function getPricing(influencer, promotion = { multiplier: 1 }) {
  const rawBase = Number(influencer.price) * (promotion.multiplier || 1);
  const base = Math.max(0, Math.round(rawBase / 10) * 10);
  const fee = Math.round(base * PLATFORM_FEE_RATE);
  return {
    base,
    fee,
    total: base,
    creatorEarning: base - fee,
    feeRate: PLATFORM_FEE_RATE,
    feePercent: PLATFORM_FEE_PERCENT,
  };
}

/**
 * Returns the money snapshot for a booking. New bookings store
 * `pricingVersion: 2` plus `feeRate` and `creatorEarning`; older bookings are
 * treated as settled under the original pricing rules so their history is not
 * rewritten. The effective fee percent is read from the booking snapshot when
 * available, falling back to the stored fee/base ratio and finally the current
 * configured fee.
 */
function getBookingMoney(booking) {
  const doc = booking && booking.toObject ? booking.toObject() : booking || {};
  const basePrice = Number(doc.basePrice) || 0;
  const isCurrentPricing = doc.pricingVersion === 2;
  let feeRate = 0;
  let feePercent = 0;

  if (isCurrentPricing) {
    if (Number.isFinite(doc.feeRate)) {
      feeRate = Number(doc.feeRate);
      feePercent = roundFeePercent(feeRate * 100);
    } else if (basePrice > 0 && Number.isFinite(doc.platformFee)) {
      feePercent = roundFeePercent((Number(doc.platformFee) / basePrice) * 100);
      feeRate = feePercent / 100;
    } else {
      feeRate = PLATFORM_FEE_RATE;
      feePercent = PLATFORM_FEE_PERCENT;
    }
  }

  const platformFee = Number.isFinite(doc.platformFee)
    ? Number(doc.platformFee)
    : isCurrentPricing
      ? Math.round(basePrice * feeRate)
      : 0;
  const creatorEarning = Number.isFinite(doc.creatorEarning)
    ? Number(doc.creatorEarning)
    : isCurrentPricing
      ? basePrice - platformFee
      : basePrice;
  const amount = Number.isFinite(doc.amount) ? Number(doc.amount) : basePrice;
  return {
    basePrice,
    platformFee,
    creatorEarning,
    amount,
    pricingVersion: isCurrentPricing ? 2 : 1,
    feeRate,
    feePercent: isCurrentPricing ? roundFeePercent(feePercent) : 0,
  };
}

module.exports = {
  PLATFORM_FEE_RATE,
  PLATFORM_FEE_PERCENT,
  roundFeePercent,
  formatFeePercent,
  TIME_SLOTS,
  AVAILABLE_TIME_SLOTS,
  getPricing,
  getBookingMoney,
};
