/**
 * TypeScript types shared across the creator app.
 */
export type Role = 'business' | 'creator';

export interface Settings {
  pushBooking: boolean;
  pushMessages: boolean;
  offers: boolean;
  theme: 'light' | 'dark' | 'system';
  language: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  businessName?: string;
  businessType?: string;
  state: string;
  city: string;
  area: string;
  bio: string;
  avatar: string;
  role: Role;
  influencerId: string | null;
  payoutUpi: string;
  walletBalance: number;
  favorites: string[];
  settings: Settings;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreatorProfile {
  id: string;
  name: string;
  handle: string;
  gender: 'Female' | 'Male';
  state: string;
  city: string;
  area: string;
  categoryIds: string[];
  followers: string;
  followersCount: number;
  avgViews: string;
  engagement: string;
  rating: number;
  reviews: number;
  price: number;
  verified: boolean;
  active: boolean;
  image: string;
  cover: string;
  about: string;
  languages: string[];
  responseTime: string;
  completedProjects: number;
  portfolio: string[];
  online: boolean;
  popularity: number;
}

export interface AuthSession {
  token: string;
  user: AuthUser;
  profile?: CreatorProfile;
}

export interface BusinessSummary {
  id: string;
  name: string;
  contactName: string;
  avatar: string;
  city: string;
  area: string;
  phone: string;
}

export type BookingStatus = 'upcoming' | 'completed' | 'cancelled';
export type RequestStatus = 'pending' | 'accepted' | 'declined';

export interface CreatorBooking {
  id: string;
  status: BookingStatus;
  requestStatus: RequestStatus;
  date: string;
  time: string;
  phone: string;
  address: string;
  city: string;
  area: string;
  instructions: string;
  amount: number;
  basePrice: number;
  platformFee: number;
  earning: number;
  feePercent?: number;
  pricingVersion?: number;
  paymentMethod: 'after' | 'wallet' | 'online';
  paymentStatus: 'pending' | 'paid' | 'refund_pending' | 'refund_failed' | 'refunded';
  paid?: boolean;
  paidAt?: string | null;
  paymentReference?: string;
  refunded?: boolean;
  cashCollected?: boolean;
  settled?: boolean;
  settledAt?: string | null;
  completedReel: string;
  declineReason: string;
  cancellationReason: string;
  acceptedAt: string | null;
  declinedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  business: BusinessSummary;
  influencer: CreatorProfile | null;
}

export type MessageSender = 'me' | 'them';

export interface Message {
  id: string;
  text: string;
  sender: MessageSender;
  createdAt: string;
  timeLabel: string;
}

export interface CreatorThread {
  id: string;
  unread: number;
  lastMessage: string;
  lastMessageAt: string;
  updatedAt: string;
  createdAt: string;
  business: BusinessSummary;
  influencer: CreatorProfile | null;
  messages: Message[];
}

export interface DashboardStats {
  pendingRequests: number;
  acceptedUpcoming: number;
  completed: number;
  thisMonth: number;
  earnings: number;
  unreadMessages: number;
  rating: number;
  reviews: number;
}

export interface Transaction {
  id: string;
  title: string;
  subtitle: string;
  amount: number;
  type: 'credit' | 'debit';
  date: string;
  status: 'completed' | 'pending' | 'failed' | 'refunded';
  method?: string;
  reference?: string;
  kind?: string;
  walletAffected?: boolean;
  createdAt: string;
}

export interface CreatorDashboard {
  profile: CreatorProfile;
  user: AuthUser;
  stats: DashboardStats;
  nextShoot: CreatorBooking | null;
  pendingRequests: CreatorBooking[];
  recentTransactions: Transaction[];
}

export interface EarningsSummary {
  totalEarned: number;
  thisMonth: number;
  withdrawn: number;
  inProgress: number;
  platformFees?: number;
  feePercent?: number;
}

export interface EarningsResponse {
  balance: number;
  payoutUpi: string;
  payoutsEnabled?: boolean;
  summary: EarningsSummary;
  transactions: Transaction[];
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
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  shortName: string;
  description: string;
  icon: string;
}

export interface FaqGroup {
  title: string;
  icon: string;
  faqs: { q: string; a: string }[];
}

export interface ContactOption {
  id: string;
  title: string;
  subtitle: string;
  action: 'chat' | 'call' | 'email';
}

export interface SupportContent {
  faqGroups: FaqGroup[];
  contactOptions: ContactOption[];
}

export interface SupportTicket {
  id: string;
  subject: string;
  message: string;
  category: string;
  status: 'open' | 'in_progress' | 'resolved';
  reference: string;
  createdAt: string;
  updatedAt: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pages: number;
}

export interface SignupPayload {
  name: string;
  email: string;
  password: string;
  phone?: string;
  followersCount: number;
  avgViews: number;
  handle: string;
  state: string;
  city: string;
  area?: string;
  categoryIds: string[];
  price: number;
  gender: 'Female' | 'Male';
  about?: string;
}
