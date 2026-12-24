/**
 * Booking request detail screen: brief, payment breakdown, timeline and actions.
 */
import React, { useCallback, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  CalendarDays,
  Check,
  Clock3,
  ExternalLink,
  FileText,
  IndianRupee,
  Info,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react-native';
import {
  AppHeader,
  AppText,
  Avatar,
  Badge,
  Button,
  Card,
  Divider,
  ErrorState,
  LoadingState,
  Page,
  Row,
  SectionHeader,
} from '@/components/ui';
import { CompleteSheet, DeclineSheet } from '@/components/actions';
import { colors, font, radius } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { useFocusQuery } from '@/hooks/useFocusQuery';
import { api, ApiError } from '@/services/api';
import type { CreatorBooking } from '@/constants/types';
import { formatDate, formatDayLabel, formatFeePercent, formatMoney, timeAgo } from '@/utils/format';

function timestamp(value?: string | null): string {
  if (!value) return '';
  return new Date(value).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function RequestDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { toast, refreshCounts } = useApp();

  const query = useFocusQuery<CreatorBooking>(
    useCallback(
      () => api.get<CreatorBooking>(`/creator/requests/${id}`).then((response) => response.data),
      [id],
    ),
  );

  const [declineOpen, setDeclineOpen] = useState(false);
  const [completeOpen, setCompleteOpen] = useState(false);
  const [declineError, setDeclineError] = useState('');
  const [completeError, setCompleteError] = useState('');
  const [accepting, setAccepting] = useState(false);
  const [declining, setDeclining] = useState(false);
  const [completing, setCompleting] = useState(false);

  const showError = useCallback(
    (error: unknown) => {
      toast(error instanceof ApiError ? error.message : 'Something went wrong.', 'error');
    },
    [toast],
  );

  const accept = async () => {
    if (!query.data) return;
    setAccepting(true);
    try {
      await api.patch(`/creator/requests/${query.data.id}/accept`);
      toast('Request accepted. The business has been notified.', 'success');
      await query.refetch();
      void refreshCounts();
    } catch (error) {
      showError(error);
    } finally {
      setAccepting(false);
    }
  };

  const decline = async (reason: string) => {
    if (!query.data || declining) return;
    setDeclineError('');
    setDeclining(true);
    try {
      await api.patch(`/creator/requests/${query.data.id}/decline`, { reason });
      toast('Request declined.', 'info');
      setDeclineOpen(false);
      await query.refetch();
      void refreshCounts();
    } catch (error) {
      if (error instanceof ApiError && error.fields.reason) setDeclineError(error.fields.reason);
      else showError(error);
    } finally {
      setDeclining(false);
    }
  };

  const complete = async (otp: string, reelUrl: string, cashCollected: boolean) => {
    if (!query.data || completing) return;
    setCompleteError('');
    setCompleting(true);
    try {
      const response = await api.patch<{
        balance: number;
        settlement?: {
          method: string;
          gross: number;
          platformFee: number;
          feePercent: number;
          net: number;
          alreadySettled: boolean;
        };
      }>(`/creator/bookings/${query.data.id}/complete`, {
        reelUrl,
        otp,
        cashCollected,
      });
      const balance = response.data.balance;
      const settlement = response.data.settlement;
      let message = `Shoot completed. Wallet balance: ${formatMoney(balance)}.`;
      if (settlement && !settlement.alreadySettled) {
        if (settlement.method === 'after') {
          message =
            settlement.platformFee > 0
              ? `Shoot completed. ${formatMoney(settlement.platformFee)} platform fee deducted from wallet. Balance: ${formatMoney(balance)}.`
              : `Shoot completed. Wallet balance: ${formatMoney(balance)}.`;
        } else if (settlement.platformFee > 0) {
          message = `Shoot completed. ${formatMoney(settlement.net)} added to wallet after ${formatFeePercent(settlement.feePercent)}% fee. Balance: ${formatMoney(balance)}.`;
        } else {
          message = `Shoot completed. ${formatMoney(settlement.net)} added to wallet. Balance: ${formatMoney(balance)}.`;
        }
      }
      toast(message, 'success');
      setCompleteOpen(false);
      await query.refetch();
      void refreshCounts();
    } catch (error) {
      if (error instanceof ApiError && error.fields.reelUrl) setCompleteError(error.fields.reelUrl);
      else showError(error);
    } finally {
      setCompleting(false);
    }
  };

  const openLink = async (url: string) => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (!supported) throw new Error('unsupported');
      await Linking.openURL(url);
    } catch {
      toast('Could not open that link on this device.', 'error');
    }
  };

  if (query.loading && !query.data) {
    return (
      <Page header={<AppHeader title="Booking details" onBack={() => router.back()} />}>
        <LoadingState label="Loading booking…" />
      </Page>
    );
  }

  if (query.error && !query.data) {
    return (
      <Page header={<AppHeader title="Booking details" onBack={() => router.back()} />}>
        <ErrorState message={query.error} onRetry={query.reload} />
      </Page>
    );
  }

  const booking = query.data;
  if (!booking) return null;

  const business = booking.business;
  const contactPhone = booking.phone || business.phone;
  const isPending = booking.requestStatus === 'pending' && booking.status === 'upcoming';
  const isAccepted = booking.requestStatus === 'accepted' && booking.status === 'upcoming';
  const isCompleted = booking.status === 'completed';
  const isCancelled = booking.status === 'cancelled';
  const isCash = booking.paymentMethod === 'after';
  const hasPlatformFee = (booking.feePercent || 0) > 0;
  const feePercentLabel = formatFeePercent(booking.feePercent);
  const paymentBadgeLabel =
    booking.paymentStatus === 'refunded'
      ? 'Payment refunded'
      : booking.paymentMethod === 'wallet'
        ? booking.paymentStatus === 'paid'
          ? 'Paid via wallet'
          : 'Wallet payment pending'
        : booking.paymentMethod === 'online'
          ? booking.paymentStatus === 'paid'
            ? 'Paid online'
            : 'Online payment pending'
          : booking.paid || booking.cashCollected
            ? `Cash collected · ${formatMoney(booking.amount)}`
            : `Collect ${formatMoney(booking.amount)} cash after shoot`;
  const paymentBadgeTone: 'success' | 'danger' | 'warning' | 'neutral' =
    booking.paymentStatus === 'paid'
      ? 'success'
      : booking.paymentStatus === 'refunded'
        ? 'danger'
        : isCash
          ? 'warning'
          : 'neutral';

  const footer = isPending ? (
    <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <Button
        label="Decline"
        variant="ghost"
        onPress={() => {
          setDeclineError('');
          setDeclineOpen(true);
        }}
        fullWidth={false}
        style={{ flex: 1 }}
      />
      <Button
        label="Accept request"
        onPress={accept}
        loading={accepting}
        fullWidth={false}
        icon={<Check size={16} color={colors.white} />}
        style={{ flex: 1.3 }}
      />
    </View>
  ) : isAccepted ? (
    <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <Button
        label="Mark shoot as completed"
        onPress={() => {
          setCompleteError('');
          setCompleteOpen(true);
        }}
        icon={<Check size={16} color={colors.white} />}
      />
    </View>
  ) : null;

  return (
    <Page
      header={<AppHeader title="Booking details" subtitle={booking.id} onBack={() => router.back()} />}
      refreshing={query.refreshing}
      onRefresh={query.refetch}
      footer={footer}
    >
      <Card
        style={[
          styles.statusBanner,
          {
            backgroundColor: isCompleted
              ? colors.successSoft
              : isCancelled
                ? colors.dangerSoft
                : isPending
                  ? colors.warningSoft
                  : colors.primarySoft,
            borderColor: isCompleted
              ? `${colors.success}33`
              : isCancelled
                ? `${colors.danger}33`
                : isPending
                  ? `${colors.warning}33`
                  : `${colors.primary}33`,
          },
        ]}
      >
        <View
          style={[
            styles.statusIcon,
            {
              backgroundColor: isCompleted
                ? colors.success
                : isCancelled
                  ? colors.danger
                  : isPending
                    ? colors.warning
                    : colors.primary,
            },
          ]}
        >
          {isCompleted ? (
            <Check size={17} color={colors.white} />
          ) : isCancelled ? (
            <X size={17} color={colors.white} />
          ) : isPending ? (
            <Sparkles size={17} color={colors.white} />
          ) : (
            <CalendarDays size={17} color={colors.white} />
          )}
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="label" style={{ fontFamily: font.bold }}>
            {isCompleted
              ? 'Shoot completed'
              : isCancelled
                ? booking.requestStatus === 'declined'
                  ? 'Request declined'
                  : 'Booking cancelled'
                : isPending
                  ? 'Waiting for your response'
                  : 'Shoot confirmed'}
          </AppText>
          <AppText variant="tiny" style={{ marginTop: 2, lineHeight: 16 }}>
            {isCompleted
              ? isCash
                ? hasPlatformFee
                  ? `${formatMoney(booking.platformFee)} platform fee was deducted from your wallet for this cash booking.`
                  : `Cash ${formatMoney(booking.amount)} was collected directly. No platform fee applies to this booking.`
                : `Your net payout of ${formatMoney(booking.earning)} has been settled.`
              : isCancelled
                ? booking.cancellationReason || 'This booking is no longer active.'
                : isPending
                  ? 'Accept to confirm the shoot with this business.'
                  : `${formatDayLabel(booking.date)} at ${booking.time}`}
          </AppText>
        </View>
      </Card>

      <SectionHeader title="Business" style={{ marginTop: 20 }} />
      <Card>
        <Row gap={12}>
          <Avatar uri={business.avatar} name={business.name} size={54} />
          <View style={{ flex: 1 }}>
            <AppText variant="label" style={{ fontFamily: font.bold }} numberOfLines={1}>
              {business.name}
            </AppText>
            <AppText variant="tiny" style={{ marginTop: 2 }} numberOfLines={1}>
              {business.contactName ? `${business.contactName} · ` : ''}
              {[business.area, business.city].filter(Boolean).join(', ')}
            </AppText>
            <Row gap={6} style={{ marginTop: 5 }}>
              <Badge label="Verified business" tone="success" icon={<ShieldCheck size={10} color={colors.success} />} />
            </Row>
          </View>
        </Row>
        <Divider style={{ marginVertical: 14 }} />
        {contactPhone ? (
          <Row gap={8} style={{ marginBottom: 12 }}>
            <Phone size={14} color={colors.muted} />
            <AppText variant="caption" color={colors.body} style={{ fontFamily: font.semibold }}>
              {contactPhone}
            </AppText>
          </Row>
        ) : null}
        {contactPhone ? (
        <Row gap={9}>
          <Pressable
            onPress={() => openLink(`tel:${contactPhone}`)}
            style={({ pressed }) => [styles.contactButton, pressed && { opacity: 0.7 }]}
            accessibilityRole="button"
          >
            <Phone size={15} color={colors.primaryDark} />
            <AppText variant="tiny" color={colors.primaryDark} style={{ fontFamily: font.semibold }}>
              Call
            </AppText>
          </Pressable>
        </Row>
        ) : null}
      </Card>

      <SectionHeader title="Shoot details" />
      <Card>
        <Row gap={11} style={{ marginBottom: 14 }}>
          <View style={styles.detailIcon}>
            <CalendarDays size={16} color={colors.primaryDark} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="tiny">DATE</AppText>
            <AppText variant="label" style={{ marginTop: 2, fontFamily: font.semibold }}>
              {formatDate(booking.date, { weekday: true, year: true })}
            </AppText>
            <AppText variant="tiny" style={{ marginTop: 1 }}>{formatDayLabel(booking.date)}</AppText>
          </View>
        </Row>
        <Row gap={11} style={{ marginBottom: 14 }}>
          <View style={styles.detailIcon}>
            <Clock3 size={16} color={colors.primaryDark} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="tiny">TIME</AppText>
            <AppText variant="label" style={{ marginTop: 2, fontFamily: font.semibold }}>
              {booking.time}
            </AppText>
            <AppText variant="tiny" style={{ marginTop: 1 }}>Plan to arrive 10 minutes early</AppText>
          </View>
        </Row>
        <Row gap={11} align="flex-start">
          <View style={styles.detailIcon}>
            <MapPin size={16} color={colors.primaryDark} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="tiny">LOCATION</AppText>
            <AppText variant="label" style={{ marginTop: 2, fontFamily: font.semibold }}>
              {booking.address}
            </AppText>
            <AppText variant="tiny" style={{ marginTop: 1 }}>
              {[booking.area, booking.city].filter(Boolean).join(', ')}
            </AppText>
          </View>
        </Row>
      </Card>

      {booking.instructions ? (
        <>
          <SectionHeader title="Brief from business" />
          <Card style={styles.brief}>
            <View style={styles.briefIcon}>
              <FileText size={16} color={colors.primaryDark} />
            </View>
            <AppText variant="body" color={colors.body} style={{ flex: 1, lineHeight: 21 }}>
              {booking.instructions}
            </AppText>
          </Card>
        </>
      ) : null}

      <SectionHeader title="Payment" />
      <Card>
        <View style={styles.moneyRow}>
          <AppText variant="caption" color={colors.body}>Booking amount</AppText>
          <AppText variant="label" style={{ fontFamily: font.semibold }}>
            {formatMoney(booking.basePrice || booking.amount)}
          </AppText>
        </View>
        <View style={styles.moneyRow}>
          <AppText variant="caption" color={colors.body}>
            {hasPlatformFee ? `Platform fee (${feePercentLabel}%)` : 'Platform fee'}
          </AppText>
          <AppText
            variant="label"
            color={booking.platformFee > 0 ? colors.danger : colors.muted}
          >
            {booking.platformFee > 0 ? `−${formatMoney(booking.platformFee)}` : formatMoney(0)}
          </AppText>
        </View>
        <Divider style={{ marginVertical: 10 }} />
        <View style={styles.moneyRow}>
          <Row gap={6}>
            <IndianRupee size={15} color={colors.success} />
            <AppText variant="label" style={{ fontFamily: font.bold }}>
              {isCash ? 'Your net earning' : 'Your payout'}
            </AppText>
          </Row>
          <AppText variant="h3" color={colors.success}>
            {formatMoney(booking.earning)}
          </AppText>
        </View>
        <View style={styles.paymentNote}>
          <Info
            size={13}
            color={isCash && !isCompleted ? colors.warning : colors.muted}
          />
          <AppText variant="tiny" style={{ flex: 1, lineHeight: 16 }}>
            {isCash
              ? isCompleted
                ? hasPlatformFee
                  ? `Cash ${formatMoney(booking.amount)} collected by you. The ${feePercentLabel}% platform fee (${formatMoney(booking.platformFee)}) was debited from your wallet.`
                  : `Cash ${formatMoney(booking.amount)} collected by you. No platform fee applies to this legacy booking.`
                : hasPlatformFee
                  ? `Collect ${formatMoney(booking.amount)} cash from the business at the shoot. After completion, the ${feePercentLabel}% platform fee (${formatMoney(booking.platformFee)}) will be deducted from your wallet. Your wallet can go negative if you take cash.`
                  : `Collect ${formatMoney(booking.amount)} cash from the business at the shoot. No platform fee applies to this legacy booking.`
              : isCompleted
                ? hasPlatformFee
                  ? `Customer paid ${formatMoney(booking.amount)} via ${booking.paymentMethod === 'wallet' ? 'CreatorBook Wallet' : 'online payment'}. Your net payout of ${formatMoney(booking.earning)} was credited after the ${feePercentLabel}% platform fee.`
                  : `Customer paid ${formatMoney(booking.amount)} via ${booking.paymentMethod === 'wallet' ? 'CreatorBook Wallet' : 'online payment'}. Your full payout of ${formatMoney(booking.earning)} was credited.`
                : hasPlatformFee
                  ? `Customer has already paid ${formatMoney(booking.amount)} via ${booking.paymentMethod === 'wallet' ? 'CreatorBook Wallet' : 'online payment'}. On completion, ${formatMoney(booking.earning)} will be credited to your wallet after the ${feePercentLabel}% platform fee.`
                  : `Customer has already paid ${formatMoney(booking.amount)} via ${booking.paymentMethod === 'wallet' ? 'CreatorBook Wallet' : 'online payment'}. On completion, your full payout of ${formatMoney(booking.earning)} will be credited.`}
          </AppText>
        </View>
        <View style={styles.payMeta}>
          <Badge label={paymentBadgeLabel} tone={paymentBadgeTone} />
          {isCompleted ? (
            <Badge
              label={
                isCash
                  ? hasPlatformFee
                    ? `Fee ${formatMoney(booking.platformFee)} deducted`
                    : 'No platform fee'
                  : 'Payout credited'
              }
              tone="success"
            />
          ) : null}
        </View>
      </Card>

      <SectionHeader title="Timeline" />
      <Card>
        <TimelineRow
          label="Request received"
          value={timestamp(booking.createdAt)}
          active
          last={!booking.acceptedAt && !booking.declinedAt && !booking.completedAt}
        />
        {booking.acceptedAt ? (
          <TimelineRow
            label="You accepted the shoot"
            value={timestamp(booking.acceptedAt)}
            active
            last={!booking.completedAt}
          />
        ) : null}
        {booking.declinedAt ? (
          <TimelineRow
            label="You declined the request"
            value={timestamp(booking.declinedAt)}
            active
            danger
            last
          />
        ) : null}
        {booking.completedAt ? (
          <TimelineRow label="Shoot completed" value={timestamp(booking.completedAt)} active last />
        ) : null}
        {!booking.acceptedAt && !booking.declinedAt && !booking.completedAt && isCancelled ? (
          <TimelineRow label="Booking cancelled" value={timestamp(booking.updatedAt)} active danger last />
        ) : null}
      </Card>

      {booking.completedReel ? (
        <Pressable
          onPress={() => openLink(booking.completedReel)}
          style={({ pressed }) => [styles.reelLink, pressed && { opacity: 0.75 }]}
          accessibilityRole="link"
        >
          <ExternalLink size={15} color={colors.primaryDark} />
          <AppText variant="label" color={colors.primaryDark} numberOfLines={1} style={{ flex: 1 }}>
            View delivered reel
          </AppText>
          <AppText variant="tiny" color={colors.muted}>{timeAgo(booking.completedAt || booking.updatedAt)}</AppText>
        </Pressable>
      ) : null}

      <View style={styles.infoNote}>
        <Info size={14} color={colors.muted} />
        <AppText variant="tiny" style={{ flex: 1, lineHeight: 16 }}>
          Need to reschedule? Contact the business directly. Cancellations affect your acceptance
          rate, so respond carefully.
        </AppText>
      </View>

      <DeclineSheet
        visible={declineOpen}
        onClose={() => setDeclineOpen(false)}
        onSubmit={decline}
        submitting={declining}
        error={declineError}
      />
      <CompleteSheet
        visible={completeOpen}
        onClose={() => setCompleteOpen(false)}
        onSubmit={complete}
        submitting={completing}
        businessName={business.name}
        error={completeError}
        paymentMethod={booking.paymentMethod}
        amount={booking.amount}
        platformFee={booking.platformFee}
        feePercent={booking.feePercent || 0}
        earning={booking.earning}
      />
    </Page>
  );
}

function TimelineRow({
  label,
  value,
  active,
  last,
  danger,
}: {
  label: string;
  value: string;
  active?: boolean;
  last?: boolean;
  danger?: boolean;
}) {
  return (
    <View style={styles.timelineRow}>
      <View style={styles.timelineRail}>
        <View
          style={[
            styles.timelineDot,
            { backgroundColor: danger ? colors.danger : active ? colors.primary : colors.line },
          ]}
        />
        {!last ? <View style={styles.timelineLine} /> : null}
      </View>
      <View style={{ flex: 1, paddingBottom: last ? 0 : 18 }}>
        <AppText variant="label" color={danger ? colors.danger : colors.ink}>
          {label}
        </AppText>
        <AppText variant="tiny" style={{ marginTop: 2 }}>
          {value}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  statusBanner: { flexDirection: 'row', alignItems: 'center', gap: 11, marginTop: 6 },
  statusIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.sm,
    paddingVertical: 10,
  },
  detailIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: colors.surfaceWarm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brief: { flexDirection: 'row', alignItems: 'flex-start', gap: 11 },
  briefIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moneyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  paymentNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    marginTop: 11,
    padding: 10,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceWarm,
  },
  payMeta: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 12, flexWrap: 'wrap' },
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    backgroundColor: colors.background,
  },
  reelLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    padding: 14,
    marginTop: 14,
  },
  infoNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingHorizontal: 4,
    marginTop: 16,
  },
  timelineRow: { flexDirection: 'row', gap: 11 },
  timelineRail: { width: 14, alignItems: 'center' },
  timelineDot: { width: 10, height: 10, borderRadius: 5, marginTop: 4 },
  timelineLine: { width: 2, flex: 1, backgroundColor: colors.line, marginTop: 4 },
});
