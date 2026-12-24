/**
 * Formatting helpers for currency, dates and labels.
 */
export function formatMoney(value?: number | null, options: { compact?: boolean } = {}): string {
  const amount = Number(value || 0);
  const sign = amount < 0 ? '−' : '';
  const absolute = Math.abs(amount);
  if (options.compact && absolute >= 100000) {
    return `${sign}₹${(absolute / 100000).toFixed(absolute % 100000 === 0 ? 0 : 1)}L`;
  }
  if (options.compact && absolute >= 1000) {
    return `${sign}₹${(absolute / 1000).toFixed(absolute % 1000 === 0 ? 0 : 1)}K`;
  }
  return `${sign}₹${Math.round(absolute).toLocaleString('en-IN')}`;
}

export function formatFeePercent(value?: number | null): string {
  const numeric = Number(value || 0);
  return String(Math.round(numeric * 100) / 100);
}

export function parseIsoDate(iso: string): Date {
  return new Date(`${iso}T12:00:00`);
}

export function formatDate(iso: string, options: { weekday?: boolean; year?: boolean } = {}): string {
  if (!iso) return '';
  const date = parseIsoDate(iso);
  return date.toLocaleDateString('en-IN', {
    ...(options.weekday ? { weekday: 'short' as const } : {}),
    day: 'numeric',
    month: 'short',
    ...(options.year ? { year: 'numeric' as const } : {}),
  });
}

export function formatDayLabel(iso: string): string {
  if (!iso) return '';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = parseIsoDate(iso);
  target.setHours(0, 0, 0, 0);
  const diff = Math.round((target.getTime() - today.getTime()) / 86400000);

  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  return formatDate(iso, { weekday: true });
}

export function daysUntil(iso: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = parseIsoDate(iso);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / 86400000);
}

export function timeAgo(iso: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  const diff = Date.now() - date.getTime();
  const minutes = Math.max(1, Math.floor(diff / 60000));
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function initials(name?: string): string {
  const parts = String(name || '')
    .replace(/[^a-zA-Z0-9 ]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return 'CB';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function greetingForHour(hour = new Date().getHours()): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function monthLabel(date = new Date()): string {
  return date.toLocaleDateString('en-IN', { month: 'long' });
}

export function firstName(name?: string): string {
  return String(name || '').trim().split(/\s+/)[0] || 'Creator';
}

export function pluralize(count: number, singular: string, plural?: string): string {
  return `${count} ${count === 1 ? singular : plural || `${singular}s`}`;
}
