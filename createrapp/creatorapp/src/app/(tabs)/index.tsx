/**
 * Dashboard tab: availability toggle, earnings snapshot, stats, pending requests and next shoot.
 */
import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  ArrowRight,
  Bell,
  CalendarDays,
  Check,
  Clock3,
  Sparkles,
  Star,
  TrendingUp,
  Wallet,
  Zap,
} from 'lucide-react-native';
import {
  AppText,
  Avatar,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  Page,
  Row,
  SectionHeader,
} from '@/components/ui';
import { QuickAction, RequestCard, StatPill, TransactionRow, UpcomingCard } from '@/components/cards';
import { CompleteSheet, DeclineSheet } from '@/components/actions';
import { colors, font, gradients, radius, shadowSoft } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { useFocusQuery } from '@/hooks/useFocusQuery';
import { api, ApiError } from '@/services/api';
import type { CreatorBooking, CreatorDashboard } from '@/constants/types';
import { firstName, formatFeePercent, formatMoney, greetingForHour } from '@/utils/format';

export default function HomeScreen() {
  const router = useRouter();
  const { counts, toast, refreshCounts } = useApp();
  const loadDashboard = useCallback(
    () => api.get<CreatorDashboard>('/creator/dashboard').then((r) => r.data),
    [],
  );
  const dashboard = useFocusQuery<CreatorDashboard>(loadDashboard);

  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [declineTarget, setDeclineTarget] = useState<CreatorBooking | null>(null);
  const [declining, setDeclining] = useState(false);
  const [completeTarget, setCompleteTarget] = useState<CreatorBooking | null>(null);
  const [completing, setCompleting] = useState(false);

  const data = dashboard.data;
  const profile = data?.profile;
  const stats = data?.stats;

  const showError = useCallback(
    (error: unknown) => {
      toast(error instanceof ApiError ? error.message : 'Something went wrong.', 'error');
    },
    [toast],
  );

  const accept = async (booking: CreatorBooking) => {
    setAcceptingId(booking.id);
    try {
      await api.patch(`/creator/requests/${booking.id}/accept`);
      toast('Request accepted. The business has been notified.', 'success');
      await dashboard.refetch();
      void refreshCounts();
    } catch (error) {
      showError(error);
    } finally {
      setAcceptingId(null);
    }
  };

  const decline = async (reason: string) => {
    if (!declineTarget) return;
    setDeclining(true);
    try {
      await api.patch(`/creator/requests/${declineTarget.id}/decline`, { reason });
      toast('Request declined.', 'info');
      setDeclineTarget(null);
      await dashboard.refetch();
      void refreshCounts();
    } catch (error) {
      showError(error);
    } finally {
      setDeclining(false);
    }
  };

  const complete = async (otp: string, reelUrl: string, cashCollected: boolean) => {
    if (!completeTarget) return;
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
      }>(`/creator/bookings/${completeTarget.id}/complete`, {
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
      setCompleteTarget(null);
      await dashboard.refetch();
      void refreshCounts();
    } catch (error) {
      showError(error);
    } finally {
      setCompleting(false);
    }
  };

  if (dashboard.loading && !data) {
    return (
      <Page header={<View style={{ height: 8 }} />}>
        <LoadingState label="Opening your studio…" />
      </Page>
    );
  }

  if (dashboard.error && !data) {
    return (
      <Page header={<View style={{ height: 8 }} />}>
        <ErrorState message={dashboard.error} onRetry={dashboard.reload} />
      </Page>
    );
  }

  if (!data || !profile || !stats) return null;

  const greeting = greetingForHour();
  const pending = data.pendingRequests || [];

  return (
    <Page
      refreshing={dashboard.refreshing}
      onRefresh={dashboard.refetch}
      contentStyle={{ paddingBottom: 12 }}
    >
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Row gap={11}>
            <Avatar uri={profile.image} name={profile.name} size={46} ring />
            <View style={{ flex: 1 }}>
              <AppText variant="tiny" style={{ letterSpacing: 0.4 }}>
                {greeting.toUpperCase()}
              </AppText>
              <AppText variant="h2" numberOfLines={1} style={{ marginTop: 1 }}>
                {firstName(profile.name)}
              </AppText>
            </View>
          </Row>
        </View>
        <Pressable
          onPress={() => router.push('/notifications')}
          accessibilityRole="button"
          accessibilityLabel="Notifications"
          style={({ pressed }) => [styles.bell, pressed && { opacity: 0.7 }]}
        >
          <Bell size={19} color={colors.ink} />
          {counts.unreadNotifications > 0 ? <View style={styles.bellDot} /> : null}
        </Pressable>
      </View>

      

      {!profile.active ? (
        <View style={styles.pendingCard}>
          <Clock3 size={17} color={colors.warning} />
          <View style={{ flex: 1 }}>
            <AppText variant="label" style={{ fontFamily: font.bold }}>
              Profile not active yet
            </AppText>
            <AppText variant="tiny" style={{ marginTop: 2, lineHeight: 16 }}>
              Please wait up to 24 hours. Our backend team is verifying your profile.
            </AppText>
          </View>
        </View>
      ) : null}

      <LinearGradient colors={gradients.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <View style={styles.heroOrb} />
        <Row justify="space-between" align="flex-start">
          <View>
            <AppText variant="tiny" color="rgba(255,255,255,0.72)" style={{ letterSpacing: 1.1 }}>
              {stats.earnings < 0 ? 'WALLET BALANCE · NEGATIVE' : 'AVAILABLE TO WITHDRAW'}
            </AppText>
            <AppText style={styles.heroValue}>{formatMoney(stats.earnings)}</AppText>
          </View>
          <View style={styles.heroBadge}>
            <TrendingUp size={13} color={colors.white} />
            <AppText style={styles.heroBadgeText}>{formatMoney(stats.thisMonth)}</AppText>
          </View>
        </Row>
        <AppText variant="caption" color="rgba(255,255,255,0.72)" style={{ marginTop: 2 }}>
          {stats.earnings < 0
            ? 'Platform fee dues from cash bookings will be adjusted from future payouts.'
            : 'Earned this month'}
        </AppText>

        <View style={styles.heroActions}>
          <Pressable
            onPress={() => {
              if (stats.earnings >= 0) router.push('/withdraw');
            }}
            disabled={stats.earnings < 0}
            accessibilityRole="button"
            accessibilityState={{ disabled: stats.earnings < 0 }}
            style={({ pressed }) => [
              styles.heroButton,
              stats.earnings < 0 && { opacity: 0.55 },
              pressed && { opacity: 0.85 },
            ]}
          >
            <Wallet size={15} color={colors.primaryDark} />
            <AppText variant="label" color={colors.primaryDark} style={{ fontFamily: font.bold }}>
              Withdraw
            </AppText>
          </Pressable>
          <Pressable
            onPress={() => router.push('/earnings')}
            accessibilityRole="button"
            style={({ pressed }) => [styles.heroGhost, pressed && { opacity: 0.7 }]}
          >
            <AppText variant="label" color={colors.white}>
              Earnings
            </AppText>
            <ArrowRight size={14} color={colors.white} />
          </Pressable>
        </View>
      </LinearGradient>

      <View style={styles.statCard}>
        <StatPill
          icon={<Zap size={16} color={colors.primaryDark} />}
          value={String(stats.pendingRequests)}
          label="Requests"
        />
        <View style={styles.statDivider} />
        <StatPill
          icon={<CalendarDays size={16} color={colors.primaryDark} />}
          value={String(stats.acceptedUpcoming)}
          label="Upcoming"
        />
        <View style={styles.statDivider} />
        <StatPill
          icon={<Check size={16} color={colors.primaryDark} />}
          value={String(stats.completed)}
          label="Completed"
        />
        <View style={styles.statDivider} />
        <StatPill
          icon={<Star size={16} color={colors.gold} />}
          value={stats.rating ? stats.rating.toFixed(1) : 'New'}
          label={`${stats.reviews} reviews`}
        />
      </View>

      <View style={styles.quickRow}>
        <QuickAction
          icon={<CalendarDays size={20} color={colors.primaryDark} />}
          label="My requests"
          badge={counts.pendingRequests}
          onPress={() => router.push('/requests')}
        />
        <QuickAction
          icon={<Wallet size={20} color={colors.primaryDark} />}
          label="Earnings"
          onPress={() => router.push('/earnings')}
        />
        <QuickAction
          icon={<Sparkles size={20} color={colors.primaryDark} />}
          label="My profile"
          onPress={() => router.push('/profile')}
        />
      </View>

      {pending.length ? (
        <>
          <SectionHeader
            title="New requests"
            actionLabel={`See all (${stats.pendingRequests})`}
            onAction={() => router.push('/requests')}
          />
          {pending.map((booking) => (
            <RequestCard
              key={booking.id}
              booking={booking}
              accepting={acceptingId === booking.id}
              onPress={() => router.push({ pathname: '/request/[id]', params: { id: booking.id } })}
              onAccept={() => accept(booking)}
              onDecline={() => setDeclineTarget(booking)}
            />
          ))}
        </>
      ) : (
        <>
          <SectionHeader title="New requests" />
          <Card style={styles.emptyCard}>
            <EmptyState
              icon={<Sparkles size={24} color={colors.primaryDark} />}
              title="You're all caught up"
              message="New booking requests from local brands will appear here. Keep your profile fresh to get discovered."
            />
          </Card>
        </>
      )}

      {data.nextShoot ? (
        <>
          <SectionHeader
            title="Up next"
            actionLabel="All shoots"
            onAction={() => router.push('/requests')}
          />
          <UpcomingCard
            booking={data.nextShoot}
            onPress={() =>
              router.push({ pathname: '/request/[id]', params: { id: data.nextShoot!.id } })
            }
            onComplete={() => setCompleteTarget(data.nextShoot)}
          />
        </>
      ) : null}

      <SectionHeader title="Recent payouts" actionLabel="View all" onAction={() => router.push('/earnings')} />
      {data.recentTransactions.length ? (
        <Card padded={false}>
          {data.recentTransactions.map((item, index) => (
            <TransactionRow
              key={item.id}
              item={item}
              last={index === data.recentTransactions.length - 1}
            />
          ))}
        </Card>
      ) : (
        <Card>
          <AppText variant="caption">Your payouts will show up here after your first shoot.</AppText>
        </Card>
      )}

      <Pressable
        onPress={() => router.push('/help')}
        style={({ pressed }) => [styles.helpCard, pressed && { opacity: 0.8 }]}
        accessibilityRole="button"
      >
        <View style={styles.helpIcon}>
          <Clock3 size={17} color={colors.primaryDark} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="label" style={{ fontFamily: font.bold }}>
            Need help with a shoot?
          </AppText>
          <AppText variant="tiny" style={{ marginTop: 2 }}>
            Our creator support team replies within a few hours.
          </AppText>
        </View>
        <ArrowRight size={16} color={colors.muted} />
      </Pressable>

      <DeclineSheet
        visible={Boolean(declineTarget)}
        onClose={() => setDeclineTarget(null)}
        onSubmit={decline}
        submitting={declining}
      />
      <CompleteSheet
        visible={Boolean(completeTarget)}
        onClose={() => setCompleteTarget(null)}
        onSubmit={complete}
        submitting={completing}
        businessName={completeTarget?.business.name || 'this business'}
        paymentMethod={completeTarget?.paymentMethod || 'after'}
        amount={completeTarget?.amount || 0}
        platformFee={completeTarget?.platformFee || 0}
        feePercent={completeTarget?.feePercent || 0}
        earning={completeTarget?.earning || 0}
      />
    </Page>
  );
}

const styles = StyleSheet.create({
  pendingCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: colors.warningSoft,
    borderWidth: 1,
    borderColor: colors.warning,
    borderRadius: radius.lg,
    padding: 12,
    marginBottom: 14,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10, marginBottom: 14 },
  bell: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadowSoft,
  },
  bellDot: {
    position: 'absolute',
    top: 10,
    right: 11,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.primary,
    borderWidth: 1.5,
    borderColor: colors.surface,
  },
  availability: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 16,
  },
  availabilityDot: { width: 7, height: 7, borderRadius: 4 },
  hero: {
    borderRadius: radius.xl,
    padding: 18,
    overflow: 'hidden',
  },
  heroOrb: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(255,255,255,0.13)',
    right: -60,
    top: -80,
  },
  heroValue: {
    fontFamily: font.extraBold,
    fontSize: 32,
    color: colors.white,
    letterSpacing: -1,
    marginTop: 3,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.18)',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 99,
  },
  heroBadgeText: { fontFamily: font.semibold, fontSize: 10.5, color: colors.white },
  heroActions: { flexDirection: 'row', alignItems: 'center', gap: 15, marginTop: 16 },
  heroButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.white,
    borderRadius: radius.sm,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  heroGhost: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  statCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    paddingVertical: 15,
    marginTop: 14,
  },
  statDivider: { width: 1, height: 34, backgroundColor: colors.lineSoft },
  quickRow: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    paddingVertical: 14,
    paddingHorizontal: 6,
    marginTop: 14,
  },
  emptyCard: { backgroundColor: colors.surfaceWarm, borderColor: colors.lineSoft },
  helpCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    padding: 14,
    marginTop: 20,
  },
  helpIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
