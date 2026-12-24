/**
 * Static FAQ content shown on the Help screen.
 */
const FAQ_GROUPS = [
  {
    title: 'Bookings & shoots',
    icon: 'calendar',
    faqs: [
      {
        q: 'How does a CreatorBook booking work?',
        a: 'Choose a creator, date and time. They shoot and edit a reel at your business, post it on Instagram, and tag your business.',
      },
      {
        q: 'Can I reschedule a confirmed booking?',
        a: 'Yes. Open My Bookings, select the booking and message the creator at least 48 hours before the shoot. Rescheduling is free when both sides agree on a new slot.',
      },
      {
        q: 'What happens if a creator cancels?',
        a: 'You will be notified immediately and any payment is refunded in full. We will also help you find a similar creator in your city at the same price.',
      },
      {
        q: 'How long does a shoot take?',
        a: 'Most shoots take 3–4 hours.',
      },
    ],
  },
  {
    title: 'Payments & refunds',
    icon: 'card',
    faqs: [
      {
        q: 'When do I pay for a booking?',
        a: 'You can choose to pay after the shoot or use your CreatorBook Wallet. No advance payment is required for most bookings.',
      },
      {
        q: 'How do refunds work?',
        a: 'Cancellations made more than 48 hours before the shoot are fully refundable. Refunds return to your wallet instantly or to your original payment method within 3–5 business days.',
      },
      {
        q: 'Is my payment secure?',
        a: 'Yes. Wallet payments are recorded securely. Real payment-gateway processing can be plugged into the existing wallet flow.',
      },
    ],
  },
  {
    title: 'Content & deliverables',
    icon: 'video',
    faqs: [
      {
        q: 'Who owns the content created?',
        a: 'You receive a commercial usage license for the content based on your package. Creators retain the right to post it on their own channels unless agreed otherwise.',
      },
      {
        q: 'How soon do I receive the final content?',
        a: 'Reels are usually posted within 3–5 days of the shoot. The creator tags your business handle in the final post.',
      },
      {
        q: 'Can I request revisions?',
        a: 'One round of minor edits is included in the package. Larger changes can be discussed with the creator directly through chat.',
      },
    ],
  },
];

const CREATOR_FAQ_GROUPS = [
  {
    title: 'Requests & shoots',
    icon: 'calendar',
    faqs: [
      {
        q: 'How do I accept a shoot request?',
        a: 'Open Requests, review the brief, date, location and payout, then tap Accept request. The business is notified instantly and the shoot moves to Upcoming. Respond quickly to keep your acceptance rate high.',
      },
      {
        q: 'Can I decline a request?',
        a: 'Yes. Tap Decline and add an optional reason. The business is notified and any wallet payment is refunded automatically. Once declined, the request moves to your History.',
      },
      {
        q: 'What happens after I complete a shoot?',
        a: 'Open the booking and tap Mark shoot as completed. You can attach the delivered reel link. Your payout is credited to your CreatorBook balance immediately.',
      },
      {
        q: 'Can a business reschedule?',
        a: 'Businesses can message you from Chats to agree on a new slot. Keep your availability up to date so you only receive shoots you can deliver.',
      },
    ],
  },
  {
    title: 'Earnings & payouts',
    icon: 'wallet',
    faqs: [
      {
        q: 'When do I get paid?',
        a: 'Your payout is credited to your balance as soon as you mark a shoot completed. It then appears in your Earnings and can be withdrawn to UPI.',
      },
      {
        q: 'How do withdrawals work?',
        a: 'Open Earnings and tap Withdraw to UPI. The minimum withdrawal is ₹500. Requests are reviewed and processed within 24 working hours.',
      },
      {
        q: 'Why is my balance lower than the booking amount?',
        a: 'The business pays a small platform fee on top of the booking. Your payout is the full base price shown on the request, with no deduction from your side.',
      },
      {
        q: 'Where do I update my UPI ID?',
        a: 'Go to Profile → Payout & UPI or edit your profile. Payouts are sent to the UPI ID saved on your CreatorBook account.',
      },
    ],
  },
  {
    title: 'Profile & account',
    icon: 'user',
    faqs: [
      {
        q: 'How do I pause new requests?',
        a: 'Use the availability toggle on Home or Profile. Pausing hides you from new requests but existing chats and confirmed shoots stay active.',
      },
      {
        q: 'How do I improve my chances of getting booked?',
        a: 'Keep your starting price current, add your best work to Portfolio, and reply to messages quickly. Complete profiles are far more likely to be booked.',
      },
      {
        q: 'How do I change my password?',
        a: 'Open Settings → Change password. Use at least 8 characters and never reuse your Instagram password.',
      },
    ],
  },
];

const CONTACT_OPTIONS = [
  {
    id: 'chat',
    title: 'Chat with support',
    subtitle: 'Average reply in under 5 minutes',
    action: 'chat',
  },
  {
    id: 'call',
    title: 'Call us',
    subtitle: '+91 98765 43210 · 9 AM to 8 PM',
    action: 'call',
  },
  {
    id: 'email',
    title: 'Email support',
    subtitle: 'support@creatorbook.in',
    action: 'email',
  },
];

module.exports = { FAQ_GROUPS, CREATOR_FAQ_GROUPS, CONTACT_OPTIONS };
