/**
 * Razorpay native Checkout wrapper. The backend remains authoritative for
 * order amounts and verifies every payment before granting value.
 */
import { Platform } from 'react-native';

export type PaymentOrder = {
  reference: string;
  orderId: string;
  keyId: string;
  amount: number;
  currency: 'INR';
};

export type RazorpayCheckoutResult = {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
};

type CheckoutOptions = {
  key: string;
  order_id: string;
  amount: string;
  currency: string;
  name: string;
  description: string;
  prefill: { name?: string; email?: string; contact?: string };
  theme: { color: string };
};

type RazorpayModule = {
  open(options: CheckoutOptions): Promise<RazorpayCheckoutResult>;
};

export async function openRazorpayCheckout(
  order: PaymentOrder,
  prefill: { name?: string; email?: string; contact?: string },
  description: string,
): Promise<RazorpayCheckoutResult> {
  if (Platform.OS === 'web') {
    throw new Error('Online payment is available in the CreatorBook mobile app.');
  }
  // Load only on native: the package has no web implementation.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const RazorpayCheckout = require('react-native-razorpay').default as RazorpayModule;
  return RazorpayCheckout.open({
    key: order.keyId,
    order_id: order.orderId,
    amount: String(order.amount),
    currency: order.currency,
    name: 'CreatorBook',
    description,
    prefill,
    theme: { color: '#2563EB' },
  });
}

export function checkoutErrorMessage(error: unknown) {
  if (error && typeof error === 'object') {
    const details = error as { description?: string; message?: string; code?: number | string };
    if (details.description) return details.description;
    if (details.message) return details.message;
    if (String(details.code) === '0') return 'Payment was cancelled. No money was added.';
  }
  return 'Payment was not completed. No money was added.';
}
