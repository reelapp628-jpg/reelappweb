/**
 * Card components for requests, bookings, transactions and similar lists.
 */
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronRight,
  Clock3,
  MapPin,
  MessageCircle,
  Wallet,
  X,
} from 'lucide-react-native';
import { AppText, Avatar, Badge, Button, IconButton } from '@/components/ui';
import { colors, font, radius } from '@/constants/theme';
import type { CreatorBooking, CreatorThread, Transaction } from '@/constants/types';
import { formatDayLabel, formatFeePercent, formatMoney, timeAgo } from '@/utils/format';

type Tone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'dark';

export function requestState(booking: CreatorBooking): { label: string; tone: Tone } {
  if (booking.status === 'completed') return { label: 'Completed', tone: 'success' };
  if (booking.status === 'cancelled') {
    return { label: booking.requestStatus === 'declined' ? 'Declined' : 'Cancelled', tone: 'danger' };
  }
  if (booking.requestStatus === 'pending') return { label: 'New request', tone: 'warning' };
  if (booking.requestStatus === 'accepted') return { label: 'Confirmed', tone: 'primary' };
  return { label: 'Upcoming', tone: 'neutral' };
}

export function RequestCard({
  booking,
  onPress,
  onAccept,
  onDecline,
  accepting,
}: {
  booking: CreatorBooking;
  onPress?: () => void;
  onAccept?: () => void;
  onDecline?: () => void;
  accepting?: boolean;
}) {
  const state = requestState(booking);
  const showActions = booking.requestStatus === 'pending' && booking.status === 'upcoming';

  return (
    <View style={styles.card}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`Request from ${booking.business.name}`}
        style={({ pressed }) => [pressed && { opacity: 0.85 }]}
      >
        <View style={styles.topRow}>
          <Avatar uri={booking.business.avatar} name={booking.business.name} size={46} />
          <View style={{ flex: 1 }}>
            <View style={styles.nameRow}>
              <AppText variant="label" numberOfLines={1} style={styles.name}>
                {booking.business.name}
              </AppText>
              <Badge label={state.label} tone={state.tone} />
            </View>
            <AppText variant="tiny" numberOfLines={1} style={{ marginTop: 2 }}>
              {booking.business.city || booking.city} · {booking.id}
            </AppText>
          </View>
        </View>

        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <CalendarDays size={14} color={colors.muted} />
            <AppText variant="caption" color={colors.inkSoft}>
              {formatDayLabel(booking.date)}
            </AppText>
          </View>
          <View style={styles.metaItem}>
            <Clock3 size={14} color={colors.muted} />
            <AppText variant="caption" color={colors.inkSoft}>
              {booking.time}
            </AppText>
          </View>
          <View style={styles.metaItem}>
            <MapPin size={14} color={colors.muted} />
            <AppText variant="caption" color={colors.inkSoft} numberOfLines={1}>
              {booking.area || booking.city}
            </AppText>
          </View>
        </View>

        <View style={styles.bottomRow}>
          <View>
            <AppText variant="tiny">
              {booking.feePercent
                ? `You earn · after ${formatFeePercent(booking.feePercent)}% fee`
                : 'You earn'}
            </AppText>
            <AppText variant="h3" style={{ marginTop: 1 }}>
              {formatMoney(booking.earning)}
            </AppText>
          </View>
          <View style={styles.viewLink}>
            <AppText variant="label" color={colors.primaryDark}>
              View details
            </AppText>
            <ChevronRight size={15} color={colors.primaryDark} />
          </View>
        </View>
      </Pressable>

      {showActions ? (
        <View style={styles.actions}>
          <Button
            label="Decline"
            variant="ghost"
            size="sm"
            onPress={onDecline}
            fullWidth={false}
            style={{ flex: 1 }}
          />
          <Button
            label="Accept request"
            size="sm"
            onPress={onAccept}
            loading={accepting}
            fullWidth={false}
            icon={<Check size={15} color={colors.white} />}
            style={{ flex: 1.25 }}
          />
        </View>
      ) : null}
    </View>
  );
}

export function UpcomingCard({
  booking,
  onPress,
  onComplete,
}: {
  booking: CreatorBooking;
  onPress?: () => void;
  onComplete?: () => void;
}) {
  return (
    <View style={styles.upcoming}>
      <View style={styles.upcomingTop}>
        <View style={styles.dateBlock}>
          <AppText style={styles.dateDay}>
            {formatDayLabel(booking.date).split(' ')[0] === 'Tomorrow'
              ? 'Tomorrow'
              : new Date(`${booking.date}T12:00:00`).getDate()}
          </AppText>
          {formatDayLabel(booking.date).split(' ')[0] !== 'Tomorrow' ? (
            <AppText style={styles.dateMonth}>
              {new Date(`${booking.date}T12:00:00`).toLocaleDateString('en-IN', { month: 'short' })}
            </AppText>
          ) : null}
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="tiny" color="rgba(255,255,255,0.55)">
            NEXT SHOOT · {booking.time}
          </AppText>
          <AppText variant="h3" color={colors.white} numberOfLines={1} style={{ marginTop: 3 }}>
            {booking.business.name}
          </AppText>
          <AppText
            variant="caption"
            color="rgba(255,255,255,0.60)"
            numberOfLines={1}
            style={{ marginTop: 2 }}
          >
            {booking.address}
          </AppText>
        </View>
      </View>
      <View style={styles.upcomingActions}>
        <Pressable
          onPress={onPress}
          style={({ pressed }) => [styles.upcomingButton, pressed && { opacity: 0.75 }]}
          accessibilityRole="button"
        >
          <AppText variant="label" color={colors.white}>
            Shoot details
          </AppText>
          <ChevronRight size={15} color={colors.white} />
        </Pressable>
        {onComplete ? (
          <Pressable
            onPress={onComplete}
            style={({ pressed }) => [styles.completeButton, pressed && { opacity: 0.8 }]}
            accessibilityRole="button"
          >
            <Check size={15} color={colors.white} />
            <AppText variant="label" color={colors.white}>
              Mark done
            </AppText>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

export function ThreadRow({ thread, onPress }: { thread: CreatorThread; onPress?: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Chat with ${thread.business.name}`}
      style={({ pressed }) => [styles.threadRow, pressed && { backgroundColor: colors.lineSoft }]}
    >
      <Avatar uri={thread.business.avatar} name={thread.business.name} size={50} online />
      <View style={{ flex: 1 }}>
        <View style={styles.threadTop}>
          <AppText variant="label" numberOfLines={1} style={{ flex: 1, fontFamily: font.bold }}>
            {thread.business.name}
          </AppText>
          <AppText variant="tiny" color={thread.unread ? colors.primaryDark : colors.muted}>
            {timeAgo(thread.lastMessageAt)}
          </AppText>
        </View>
        <View style={styles.threadBottom}>
          <AppText
            variant="caption"
            color={thread.unread ? colors.inkSoft : colors.muted}
            numberOfLines={1}
            style={{ flex: 1 }}
          >
            {thread.lastMessage || 'Start the conversation'}
          </AppText>
          {thread.unread > 0 ? (
            <View style={styles.unread}>
              <AppText style={styles.unreadText}>{thread.unread > 9 ? '9+' : thread.unread}</AppText>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

export function TransactionRow({
  item,
  last,
}: {
  item: Transaction;
  last?: boolean;
}) {
  const credit = item.type === 'credit';
  const affectsWallet = item.walletAffected !== false;
  const kindLabels: Record<string, string> = {
    topup: 'Wallet top-up',
    booking_payment: 'Booking payment',
    booking_refund: 'Booking refund',
    booking_payout: 'Booking payout',
    platform_fee: 'Platform fee',
    withdrawal: 'Withdrawal',
    withdrawal_reversal: 'Withdrawal reversal',
  };
  const methodLabel =
    item.method === 'online'
      ? 'Online'
      : item.method === 'wallet'
        ? 'Wallet'
        : item.method === 'cash'
          ? 'Cash'
          : item.method === 'upi'
            ? 'UPI'
            : item.method?.toUpperCase() || '';
  const detail =
    item.subtitle ||
    (item.kind ? kindLabels[item.kind] || item.kind.replace(/_/g, ' ') : '') ||
    item.date;
  return (
    <View style={[styles.txRow, !last && styles.txDivider]}>
      <View
        style={[
          styles.txIcon,
          {
            backgroundColor: !affectsWallet
              ? colors.surfaceWarm
              : credit
                ? colors.successSoft
                : colors.dangerSoft,
          },
        ]}
      >
        {credit ? (
          <ArrowDownLeft size={17} color={affectsWallet ? colors.success : colors.muted} />
        ) : (
          <ArrowUpRight size={17} color={affectsWallet ? colors.danger : colors.muted} />
        )}
      </View>
      <View style={{ flex: 1 }}>
        <AppText variant="label" numberOfLines={1}>
          {item.title}
        </AppText>
        <AppText variant="tiny" numberOfLines={1} style={{ marginTop: 2 }}>
          {detail}
        </AppText>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <AppText
          variant="label"
          color={!affectsWallet ? colors.muted : credit ? colors.success : colors.ink}
          style={{ fontFamily: font.bold }}
        >
          {credit ? '+' : '−'}
          {formatMoney(item.amount)}
        </AppText>
        <AppText variant="tiny" style={{ marginTop: 2 }}>
          {!affectsWallet
            ? 'No wallet change'
            : methodLabel
              ? `${methodLabel} · ${item.date}`
          : item.date}
          {item.status !== 'completed' ? ` · ${item.status.replace('_', ' ')}` : ''}
        </AppText>
      </View>
    </View>
  );
}

export function QuickAction({
  icon,
  label,
  badge,
  onPress,
}: {
  icon: React.ReactNode;
  label: string;
  badge?: number;
  onPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.quickAction, pressed && { opacity: 0.7 }]}
    >
      <View style={styles.quickIcon}>
        {icon}
        {badge ? (
          <View style={styles.quickBadge}>
            <AppText style={styles.quickBadgeText}>{badge > 9 ? '9+' : badge}</AppText>
          </View>
        ) : null}
      </View>
      <AppText variant="tiny" color={colors.inkSoft} numberOfLines={1}>
        {label}
      </AppText>
    </Pressable>
  );
}

export function StatPill({
  icon,
  value,
  label,
}: {
  icon: React.ReactNode;
  value: string;
  label: string;
}) {
  return (
    <View style={styles.statPill}>
      <View style={styles.statIcon}>{icon}</View>
      <AppText variant="h3" style={{ fontSize: 16 }}>
        {value}
      </AppText>
      <AppText variant="tiny" numberOfLines={1}>
        {label}
      </AppText>
    </View>
  );
}

export function ChatIconButton({ onPress }: { onPress?: () => void }) {
  return (
    <IconButton
      icon={<MessageCircle size={18} color={colors.ink} />}
      label="Message business"
      onPress={onPress}
    />
  );
}

export function WalletIcon({ size = 18 }: { size?: number }) {
  return <Wallet size={size} color={colors.primaryDark} />;
}

export function DeclineIcon({ size = 16 }: { size?: number }) {
  return <X size={size} color={colors.danger} />;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 16,
    marginBottom: 12,
  },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { flex: 1, fontFamily: font.bold },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 14, flexWrap: 'wrap' },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 13,
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
  },
  viewLink: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  actions: {
    flexDirection: 'row',
    gap: 9,
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
  },
  upcoming: {
    backgroundColor: colors.dark,
    borderRadius: radius.xl,
    padding: 16,
  },
  upcomingTop: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  dateBlock: {
    width: 54,
    height: 58,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateDay: { fontFamily: font.extraBold, fontSize: 17, color: colors.white },
  dateMonth: {
    fontFamily: font.semibold,
    fontSize: 9.5,
    color: 'rgba(255,255,255,0.55)',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  upcomingActions: { flexDirection: 'row', gap: 9, marginTop: 15 },
  upcomingButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 11,
    borderRadius: radius.sm,
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  completeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 11,
    borderRadius: radius.sm,
    backgroundColor: colors.primary,
  },
  threadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
    marginBottom: 10,
  },
  threadTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  threadBottom: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  unread: {
    minWidth: 19,
    height: 19,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  unreadText: { fontFamily: font.bold, fontSize: 10, color: colors.white },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    paddingHorizontal: 16,
  },
  txDivider: { borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  txIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickAction: { alignItems: 'center', flex: 1, gap: 7 },
  quickIcon: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: colors.surfaceWarm,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  quickBadgeText: { fontFamily: font.bold, fontSize: 8.5, color: colors.white },
  statPill: { flex: 1, alignItems: 'center', gap: 2 },
  statIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: colors.surfaceWarm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 3,
  },
});
