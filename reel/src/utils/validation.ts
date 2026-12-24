/**
 * Shared client-side form validators.
 *
 * These rules mirror backend/src/validators/common.validator.js so users see
 * the same limits before a request is sent. The API stays the source of truth.
 */
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const UPI_RE = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9.-]{1,63}$/;
export const HANDLE_RE = /^@?[a-zA-Z0-9._]{2,40}$/;
// Optional +91 / 91 / 0 prefix followed by a 10-digit Indian mobile number.
const PHONE_RE = /^(?:\+?91|0)?[6-9]\d{9}$/;

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;
export const MAX_PORTFOLIO = 12;
export const MIN_TOP_UP = 100;
export const MAX_TOP_UP = 100000;
export const MIN_WITHDRAWAL = 500;
export const MAX_WITHDRAWAL = 200000;

export function isValidEmail(value: string): boolean {
  const email = value.trim();
  return email.length > 0 && email.length <= 160 && EMAIL_RE.test(email);
}

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, '');
}

export function isValidIndianMobile(value: string): boolean {
  const compact = value.trim().replace(/[\s-]/g, '');
  return compact.length <= 20 && PHONE_RE.test(compact);
}

export function isValidPassword(value: string): boolean {
  return value.length >= PASSWORD_MIN && value.length <= PASSWORD_MAX;
}

export function isValidHandle(value: string): boolean {
  const handle = value.trim();
  return handle.length >= 2 && handle.length <= 41 && HANDLE_RE.test(handle);
}

/** Lower-cases the handle and makes sure it starts with "@". */
export function normalizeHandle(value: string): string {
  const handle = value.trim().toLowerCase().replace(/\s+/g, '');
  return handle.startsWith('@') ? handle : `@${handle}`;
}

export function isValidUpi(value: string): boolean {
  const upi = value.trim();
  return upi.length <= 80 && UPI_RE.test(upi);
}

/** Only absolute http(s) URLs with a hostname are accepted. */
export function isValidHttpUrl(value: string): boolean {
  const raw = value.trim();
  if (!raw || raw.length > 500) return false;
  try {
    const url = new URL(raw);
    return (url.protocol === 'http:' || url.protocol === 'https:') && Boolean(url.hostname);
  } catch {
    return false;
  }
}

/** True when value is a whole number (digits only) within [min, max]. */
export function isWholeNumberInRange(value: string | number, min: number, max: number): boolean {
  const text = String(value).trim();
  if (!/^\d+$/.test(text)) return false;
  const amount = Number(text);
  return Number.isSafeInteger(amount) && amount >= min && amount <= max;
}

/** Returns the first backend field error for the given keys, or ''. */
export function firstFieldError(fields: Record<string, string> | undefined, ...keys: string[]): string {
  if (!fields) return '';
  for (const key of keys) {
    if (fields[key]) return fields[key];
  }
  return '';
}
