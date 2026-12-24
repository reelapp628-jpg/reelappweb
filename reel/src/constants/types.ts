/**
 * TypeScript types shared across the business app.
 */
import { ImageSource } from 'expo-image';

export type City = string;

export type Gender = 'Female' | 'Male';

export type PromotionId = 'reel';

export type BookingStatus = 'upcoming' | 'completed' | 'cancelled';
export type RequestStatus = 'pending' | 'accepted' | 'declined';

export interface User {
  name: string;
  email: string;
  phone: string;
  businessName: string;
  businessType: string;
  city: City;
  bio: string;
  avatar: ImageSource;
}

export interface Category {
  id: string;
  name: string;
  shortName: string;
  description: string;
}

export interface Promotion {
  id: PromotionId;
  name: string;
  subtitle: string;
  description: string;
  duration: string;
  multiplier: number;
  includes: string[];
}

export interface Influencer {
  id: string;
  name: string;
  handle: string;
  gender: Gender;
  city: City;
  categoryIds: string[];
  followers: string;
  followersCount: number;
  avgViews: string;
  engagement: string;
  rating: number;
  reviews: number;
  price: number;
  verified: boolean;
  image: ImageSource;
  cover: ImageSource;
  about: string;
  languages: string[];
  responseTime: string;
  completedProjects: number;
  portfolio: ImageSource[];
  online: boolean;
  popularity: number;
}

export interface Booking {
  id: string;
  influencerId: string;
  promotionId: PromotionId;
  date: string;
  time: string;
  businessName: string;
  phone: string;
  address: string;
  city: string;
  instructions: string;
  amount: number;
  basePrice: number;
  platformFee: number;
  status: BookingStatus;
  requestStatus: RequestStatus;
  paymentMethod: 'after' | 'wallet' | 'online';
  paymentStatus: 'pending' | 'paid' | 'refund_pending' | 'refund_failed' | 'refunded';
  paid: boolean;
  paymentReference: string;
  refunded: boolean;
  otp: string;
  reelUrl: string;
  cancellationReason: string;
  declineReason: string;
  reviewed?: boolean;
  createdAt: string;
  influencer?: Influencer;
}

export interface PlatformStats {
  creators: number;
  businesses: number;
  completedCampaigns: number;
  categories: number;
  cities: number;
  avgRating: number;
  reviews: number;
}

export interface BookingDraft {
  influencerId: string;
  promotionId: PromotionId;
  date: string;
  time: string;
  businessName: string;
  phone: string;
  address: string;
  instructions: string;
  city: string;
}

export type MessageSender = 'me' | 'them';

export interface Message {
  id: string;
  text: string;
  sender: MessageSender;
  createdAt: string;
  timeLabel: string;
}

export interface Thread {
  id: string;
  influencerId: string;
  messages: Message[];
  online: boolean;
  unread: number;
}

export type NotificationType = 'booking' | 'offer' | 'message' | 'reminder' | 'system';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  time: string;
  read: boolean;
  route?: string;
}

export interface Transaction {
  id: string;
  title: string;
  subtitle: string;
  amount: number;
  type: 'credit' | 'debit';
  date: string;
  status: 'completed' | 'pending' | 'failed' | 'refunded';
  method: string;
  reference: string;
  kind: string;
  walletAffected: boolean;
}

export interface FilterState {
  city: City | 'All';
  category: string;
  gender: Gender | 'All';
  price: 'all' | 'under1500' | '1500to2500' | 'above2500';
  rating: number;
  sort: 'popular' | 'priceLow' | 'priceHigh' | 'followers' | 'rating';
}
