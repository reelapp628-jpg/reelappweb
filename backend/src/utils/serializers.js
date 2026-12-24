/**
 * Serializers that convert Mongoose documents into the JSON shapes the apps expect.
 * Media fields only pass through absolute http(s) URLs (Cloudinary uploads);
 * anything else becomes an empty string so the apps render their own fallbacks.
 */
const { timeAgo, formatDate } = require('./time');
const { getBookingMoney } = require('./pricing');

function mediaUrl(value) {
  if (!value) return '';
  return /^https?:\/\//i.test(value) ? value : '';
}

function toUser(user) {
  const obj = user.toObject ? user.toObject() : { ...user };
  delete obj.passwordHash;
  delete obj.__v;
  return {
    id: String(obj._id),
    name: obj.name,
    email: obj.email,
    phone: obj.phone || '',
    businessName: obj.businessName || '',
    businessType: obj.businessType || '',
    state: obj.state || '',
    city: obj.city || '',
    area: obj.area || '',
    bio: obj.bio || '',
    avatar: mediaUrl(obj.avatar),
    role: obj.role || 'business',
    influencerId: obj.influencer ? String(obj.influencer) : null,
    payoutUpi: obj.payoutUpi || '',
    walletBalance: obj.walletBalance || 0,
    favorites: (obj.favorites || []).map(String),
    settings: obj.settings || {},
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
}

function toInfluencer(influencer) {
  if (!influencer) return null;
  const obj = influencer.toObject ? influencer.toObject() : { ...influencer };
  return {
    id: String(obj._id),
    name: obj.name,
    handle: obj.handle,
    gender: obj.gender,
    state: obj.state || '',
    city: obj.city,
    area: obj.area || '',
    categoryIds: obj.categoryIds || [],
    followers: Number.isFinite(obj.followersCount) &&
      (obj.followersCount > 0 || !obj.followers || obj.followers === '0')
      ? obj.followersCount.toLocaleString('en-IN')
      : obj.followers || '0',
    followersCount: obj.followersCount,
    avgViews: Number.isFinite(obj.avgViewsCount)
      ? obj.avgViewsCount.toLocaleString('en-IN')
      : obj.avgViews || '0',
    engagement: obj.engagement,
    rating: obj.rating,
    reviews: obj.reviews,
    price: obj.price,
    verified: obj.verified,
    active: Boolean(obj.active),
    image: mediaUrl(obj.image),
    cover: mediaUrl(obj.cover),
    about: obj.about,
    languages: obj.languages || [],
    responseTime: obj.responseTime,
    completedProjects: obj.completedProjects,
    portfolio: (obj.portfolio || []).map(mediaUrl),
    online: obj.online,
    popularity: obj.popularity,
    createdAt: obj.createdAt,
  };
}

function toInfluencerSummary(influencer) {
  if (!influencer) return null;
  const full = toInfluencer(influencer);
  return {
    id: full.id,
    name: full.name,
    handle: full.handle,
    image: full.image,
    city: full.city,
    area: full.area,
    rating: full.rating,
    reviews: full.reviews,
    followers: full.followers,
    verified: full.verified,
    online: full.online,
    price: full.price,
  };
}

function toBooking(booking, influencer) {
  const obj = booking.toObject ? booking.toObject() : { ...booking };
  const influencerDoc = influencer || (obj.influencer && obj.influencer.name ? obj.influencer : null);
  const money = getBookingMoney(obj);
  return {
    id: obj.code || obj.id,
    influencerId: influencerDoc ? String(influencerDoc._id) : String(obj.influencer),
    promotionId: obj.promotionId,
    date: obj.date,
    time: obj.time,
    businessName: obj.businessName,
    phone: obj.phone || '',
    address: obj.address,
    city: obj.city,
    area: obj.area,
    instructions: obj.instructions || '',
    amount: obj.amount,
    basePrice: obj.basePrice,
    // Customers pay only the listed package price; the creator platform fee is
    // deducted from the creator, so the customer-facing fee is zero for new
    // pricing. Legacy bookings keep their historical stored value.
    platformFee: money.pricingVersion === 2 ? 0 : money.platformFee,
    status: obj.status,
    requestStatus: obj.requestStatus || 'pending',
    paymentMethod: obj.paymentMethod || 'after',
    paymentStatus: obj.paymentStatus || (obj.paid ? 'paid' : 'pending'),
    paid: Boolean(obj.paid),
    paidAt: obj.paidAt || null,
    paymentReference: obj.paymentReference || '',
    refunded: Boolean(obj.refunded),
    reelUrl: obj.completedReel || '',
    otp:
      obj.requestStatus === 'accepted' && obj.status === 'upcoming'
        ? obj.completionOtp || ''
        : '',
    cancelledAt: obj.cancelledAt || null,
    cancellationReason: obj.cancellationReason || '',
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
    influencer: toInfluencerSummary(influencerDoc),
  };
}

function toMessage(message) {
  return {
    id: String(message._id),
    text: message.text,
    sender: message.sender,
    createdAt: message.createdAt,
    timeLabel: message.timeLabel,
  };
}

function toThread(thread, influencer) {
  const obj = thread.toObject ? thread.toObject() : { ...thread };
  const messages = obj.messages || [];
  const last = messages[messages.length - 1];
  const influencerDoc = influencer || (obj.influencer && obj.influencer.name ? obj.influencer : null);
  return {
    id: String(obj._id),
    influencerId: influencerDoc ? String(influencerDoc._id) : String(obj.influencer),
    online: Boolean(obj.online),
    unread: obj.unread || 0,
    lastMessage: last ? last.text : '',
    lastMessageAt: obj.lastMessageAt,
    updatedAt: obj.updatedAt,
    createdAt: obj.createdAt,
    influencer: toInfluencerSummary(influencerDoc),
    messages: messages.map(toMessage),
  };
}

function toBusinessSummary(user, fallback = {}) {
  const obj = user || {};
  return {
    id: obj._id ? String(obj._id) : '',
    name: obj.businessName || fallback.businessName || obj.name || 'Business',
    contactName: obj.name || fallback.name || '',
    avatar: mediaUrl(obj.avatar || ''),
    city: obj.city || fallback.city || '',
    area: obj.area || fallback.area || '',
    phone: obj.phone || '',
  };
}

function toCreatorBooking(booking, influencer, business) {
  const obj = booking.toObject ? booking.toObject() : { ...booking };
  const canViewBusinessPhone = obj.requestStatus === 'accepted';
  const money = getBookingMoney(obj);
  const isV2 = money.pricingVersion === 2;
  const businessSummary = toBusinessSummary(business, {
    businessName: obj.businessName,
    city: obj.city,
    area: obj.area,
  });
  return {
    id: obj.code || obj.id,
    status: obj.status,
    requestStatus: obj.requestStatus || 'pending',
    date: obj.date,
    time: obj.time,
    phone: canViewBusinessPhone ? obj.phone || businessSummary.phone || '' : '',
    address: obj.address,
    city: obj.city,
    area: obj.area,
    instructions: obj.instructions || '',
    amount: obj.amount,
    basePrice: obj.basePrice,
    platformFee: isV2 ? money.platformFee : 0,
    earning: money.creatorEarning,
    feePercent: isV2 ? money.feePercent : 0,
    pricingVersion: money.pricingVersion,
    paymentMethod: obj.paymentMethod || 'after',
    paymentStatus: obj.paymentStatus || (obj.paid ? 'paid' : 'pending'),
    paid: Boolean(obj.paid),
    paidAt: obj.paidAt || null,
    paymentReference: obj.paymentReference || '',
    refunded: Boolean(obj.refunded),
    cashCollected: Boolean(obj.cashCollected),
    settled: Boolean(obj.earningCredited),
    settledAt: obj.settledAt || null,
    completedReel: obj.completedReel || '',
    declineReason: obj.declineReason || '',
    cancellationReason: obj.cancellationReason || '',
    acceptedAt: obj.acceptedAt || null,
    declinedAt: obj.declinedAt || null,
    completedAt: obj.completedAt || null,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
    business: {
      ...businessSummary,
      phone: canViewBusinessPhone ? obj.phone || businessSummary.phone || '' : '',
    },
    influencer: toInfluencerSummary(influencer),
  };
}

function toCreatorThread(thread, influencer, business) {
  const obj = thread.toObject ? thread.toObject() : { ...thread };
  const messages = obj.messages || [];
  const last = messages[messages.length - 1];
  return {
    id: String(obj._id),
    unread: obj.creatorUnread || 0,
    lastMessage: last ? last.text : '',
    lastMessageAt: obj.lastMessageAt,
    updatedAt: obj.updatedAt,
    createdAt: obj.createdAt,
    business: toBusinessSummary(business),
    influencer: toInfluencerSummary(influencer),
    messages: messages.map((message) => ({
      ...toMessage(message),
      // Messages are stored relative to the business owner; invert for the creator.
      sender: message.sender === 'me' ? 'them' : 'me',
    })),
  };
}

function toCreatorMessage(message) {
  return {
    ...toMessage(message),
    sender: message.sender === 'me' ? 'them' : 'me',
  };
}

function toNotification(notification) {
  const obj = notification.toObject ? notification.toObject() : { ...notification };
  return {
    id: String(obj._id),
    type: obj.type,
    title: obj.title,
    message: obj.message,
    time: timeAgo(obj.createdAt),
    read: Boolean(obj.read),
    route: obj.route || '',
    createdAt: obj.createdAt,
  };
}

function toTransaction(transaction) {
  const obj = transaction.toObject ? transaction.toObject() : { ...transaction };
  return {
    id: String(obj._id),
    title: obj.title,
    subtitle: obj.subtitle || '',
    amount: obj.amount,
    type: obj.type,
    date: formatDate(obj.createdAt),
    status: obj.status,
    method: obj.method || '',
    reference: obj.reference || '',
    kind: obj.kind || '',
    walletAffected: obj.walletAffected !== false,
    createdAt: obj.createdAt,
  };
}

function toReview(review) {
  const obj = review.toObject ? review.toObject() : { ...review };
  return {
    id: String(obj._id),
    name: obj.name,
    businessName: obj.businessName || '',
    rating: obj.rating,
    text: obj.text,
    date: obj.date || 'Recently',
    createdAt: obj.createdAt,
  };
}

function toTicket(ticket) {
  const obj = ticket.toObject ? ticket.toObject() : { ...ticket };
  return {
    id: String(obj._id),
    subject: obj.subject,
    message: obj.message,
    category: obj.category,
    status: obj.status,
    reference: obj.reference || '',
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
}

function toCategory(category) {
  const obj = category.toObject ? category.toObject() : { ...category };
  return {
    id: String(obj._id),
    name: obj.name,
    shortName: obj.shortName,
    description: obj.description,
    icon: obj.icon || '',
  };
}

function toPromotion(promotion) {
  const obj = promotion.toObject ? promotion.toObject() : { ...promotion };
  return {
    id: String(obj._id),
    name: obj.name,
    subtitle: obj.subtitle,
    description: obj.description,
    duration: obj.duration,
    multiplier: obj.multiplier,
    includes: obj.includes || [],
  };
}

module.exports = {
  mediaUrl,
  toUser,
  toInfluencer,
  toInfluencerSummary,
  toBooking,
  toBusinessSummary,
  toCreatorBooking,
  toCreatorThread,
  toCreatorMessage,
  toMessage,
  toThread,
  toNotification,
  toTransaction,
  toReview,
  toTicket,
  toCategory,
  toPromotion,
};
