/**
 * Converts API responses into app types (including media URL resolution for portfolio images/videos).
 */
import { ImageSource } from 'expo-image';
import { mediaUrl } from './api';
import { AppNotification, Booking, Category, City, Influencer, Message, Promotion, Thread, Transaction, User } from '@/constants/types';

const image = (value?: string | null): ImageSource => ({ uri: mediaUrl(value) });
const number = (value: unknown) => Number(value) || 0;

export function adaptUser(raw: any): User {
  return {
    name: raw.name || '', email: raw.email || '', phone: raw.phone || '',
    businessName: raw.businessName || '', businessType: raw.businessType || '',
    city: raw.city || '', bio: raw.bio || '',
    avatar: image(raw.avatar),
  };
}

export function adaptCategory(raw: any): Category {
  return { id: String(raw.id), name: raw.name || '', shortName: raw.shortName || raw.name || '', description: raw.description || '' };
}

export function adaptInfluencer(raw: any): Influencer {
  return {
    id: String(raw.id), name: raw.name || '', handle: raw.handle || '', gender: raw.gender || 'Female',
    city: raw.city || '', categoryIds: raw.categoryIds || [],
    followers: raw.followers || '0', followersCount: number(raw.followersCount), avgViews: raw.avgViews || '0',
    engagement: raw.engagement || '', rating: number(raw.rating), reviews: number(raw.reviews),
    price: number(raw.price), verified: Boolean(raw.verified), image: image(raw.image), cover: image(raw.cover),
    about: raw.about || '', languages: raw.languages || [], responseTime: raw.responseTime || '',
    completedProjects: number(raw.completedProjects), portfolio: (raw.portfolio || []).map(image),
    online: Boolean(raw.online), popularity: number(raw.popularity),
  };
}

export function adaptPromotion(raw: any): Promotion {
  return { id: raw.id, name: raw.name || '', subtitle: raw.subtitle || '', description: raw.description || '', duration: raw.duration || '', multiplier: number(raw.multiplier) || 1, includes: raw.includes || [] };
}

export function adaptBooking(raw: any): Booking {
  const requestStatus = ['pending', 'accepted', 'declined'].includes(raw.requestStatus)
    ? raw.requestStatus
    : 'accepted';
  const paymentStatus = ['pending', 'paid', 'refund_pending', 'refund_failed', 'refunded'].includes(raw.paymentStatus)
    ? raw.paymentStatus
    : 'pending';
  const paymentMethod = ['after', 'wallet', 'online'].includes(raw.paymentMethod)
    ? raw.paymentMethod
    : 'after';
  return {
    id: raw.id, influencerId: String(raw.influencerId), promotionId: raw.promotionId || 'reel',
    date: raw.date, time: raw.time, businessName: raw.businessName || '', phone: raw.phone || '',
    address: raw.address || '',
    city: raw.city || '', instructions: raw.instructions || '',
    amount: number(raw.amount), basePrice: number(raw.basePrice), platformFee: number(raw.platformFee),
    status: raw.status || 'upcoming', requestStatus,
    paymentMethod,
    paymentStatus, paid: Boolean(raw.paid ?? paymentStatus === 'paid'),
    paymentReference: raw.paymentReference || '',
    refunded: Boolean(raw.refunded),
    otp: raw.otp || '', reelUrl: raw.reelUrl || '',
    cancellationReason: raw.cancellationReason || '', declineReason: raw.declineReason || '',
    reviewed: Boolean(raw.reviewed),
    createdAt: raw.createdAt || '',
    influencer: raw.influencer ? adaptInfluencer(raw.influencer) : undefined,
  };
}

export function adaptMessage(raw: any): Message {
  return { id: String(raw.id), text: raw.text || '', sender: raw.sender === 'them' ? 'them' : 'me', createdAt: raw.createdAt || '', timeLabel: raw.timeLabel || '' };
}

export function adaptThread(raw: any): Thread {
  return { id: String(raw.id), influencerId: String(raw.influencerId), online: Boolean(raw.online), unread: number(raw.unread), messages: (raw.messages || []).map(adaptMessage) };
}

export function adaptNotification(raw: any): AppNotification {
  const type = ['booking', 'offer', 'message', 'reminder', 'system'].includes(raw.type) ? raw.type : 'system';
  return { id: String(raw.id), type, title: raw.title || '', message: raw.message || '', time: raw.time || '', read: Boolean(raw.read), route: raw.route || '' };
}

export function adaptTransaction(raw: any): Transaction {
  return {
    id: String(raw.id), title: raw.title || '', subtitle: raw.subtitle || '',
    amount: number(raw.amount), type: raw.type === 'debit' ? 'debit' : 'credit',
    date: raw.date || '',
    status: ['pending', 'failed', 'refunded'].includes(raw.status) ? raw.status : 'completed',
    method: raw.method || '', reference: raw.reference || '', kind: raw.kind || '',
    walletAffected: raw.walletAffected !== false,
  };
}

export function adaptCity(raw: any): { name: City; count: number } {
  return { name: raw.name, count: number(raw.count) };
}
