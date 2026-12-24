/**
 * Formatting helpers for currency, dates and labels.
 */
import { BookingStatus, City, FilterState, Influencer, Promotion, PromotionId } from '@/constants/types';

export function formatCurrency(value: number, compact = false): string {
  if (compact && value >= 100000) {
    return `₹${(value / 100000).toFixed(1).replace('.0', '')}L`;
  }
  return `₹${Math.round(value).toLocaleString('en-IN')}`;
}

export function getPromotion(id: PromotionId): Promotion {
  return { id, name: 'Shoot + Reel Post', subtitle: 'All included', description: 'Creator shoots and edits a reel at your business, then posts it on Instagram and tags you.', duration: '3–4 hours', multiplier: 1, includes: ['Shoot at your business', 'Reel editing', 'Instagram post', 'Your business tagged'] };
}

export function getPromotionPrice(influencer: Influencer, promotionId: PromotionId): number {
  void promotionId;
  return Math.round(influencer.price / 10) * 10;
}

export function getBookingTotal(influencer: Influencer, promotionId: PromotionId): {
  base: number;
  fee: number;
  total: number;
} {
  const base = getPromotionPrice(influencer, promotionId);
  // Customers pay only the creator's listed package price. The platform
  // fee is deducted from the creator's settlement, not added to the customer.
  return { base, fee: 0, total: base };
}

export const PLATFORM_FEE = 0;

export function formatDateLong(date: string): string {
  if (!date) return '';
  const parsed = new Date(`${date}T12:00:00`);
  return parsed.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateShort(date: string): string {
  if (!date) return '';
  const parsed = new Date(`${date}T12:00:00`);
  return parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function formatMonth(date: Date): string {
  return date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

export function getStatusLabel(status: BookingStatus, requestStatus?: 'pending' | 'accepted' | 'declined'): string {
  if (status === 'upcoming') return requestStatus === 'pending' ? 'Pending approval' : 'Confirmed';
  if (status === 'completed') return 'Completed';
  return requestStatus === 'declined' ? 'Declined' : 'Cancelled';
}

export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.max(1, Math.floor(diff / 60000));
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function filterAndSortInfluencers(
  influencers: Influencer[],
  score: string,
  filters: FilterState,
): Influencer[] {
  const query = score.trim().toLowerCase();
  const output = influencers.filter((creator) => {
    const matchesQuery =
      query.length === 0 ||
      creator.name.toLowerCase().includes(query) ||
      creator.handle.toLowerCase().includes(query) ||
      creator.city.toLowerCase().includes(query);
    const matchesCity = filters.city === 'All' || creator.city === filters.city;
    const matchesCategory = filters.category === 'all' || creator.categoryIds.includes(filters.category);
    const matchesGender = filters.gender === 'All' || creator.gender === filters.gender;
    const matchesRating = creator.rating >= filters.rating;
    let matchesPrice = true;
    if (filters.price === 'under1500') matchesPrice = creator.price < 1500;
    if (filters.price === '1500to2500') matchesPrice = creator.price >= 1500 && creator.price <= 2500;
    if (filters.price === 'above2500') matchesPrice = creator.price > 2500;
    return (
      matchesQuery &&
      matchesCity &&
      matchesCategory &&
      matchesGender &&
      matchesRating &&
      matchesPrice
    );
  });

  return [...output].sort((a, b) => {
    switch (filters.sort) {
      case 'priceLow':
        return a.price - b.price;
      case 'priceHigh':
        return b.price - a.price;
      case 'followers':
        return b.followersCount - a.followersCount;
      case 'rating':
        return b.rating - a.rating;
      default:
        return b.popularity - a.popularity;
    }
  });
}

export function getCategoryName(categoryId: string): string {
  return categoryId
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function getCityLabel(city: City | 'All'): string {
  return city === 'All' ? 'All cities' : city;
}

export function pad(value: number): string {
  return String(value).padStart(2, '0');
}

export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}
