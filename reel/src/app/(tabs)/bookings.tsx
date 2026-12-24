/**
 * Bookings tab: upcoming, completed and cancelled bookings.
 */
import React, { useCallback, useMemo, useState } from 'react';
import { Linking, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  BadgeCheck,
  Bell,
  CalendarDays,
  CalendarX2,
  ChevronRight,
  Clock3,
  MapPin,
  Navigation,
  Star,
  X,
} from 'lucide-react-native';
import {
  Avatar,
  BottomSheet,
  Button,
  EmptyState,
  Screen,
  StatusBadge,
} from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { colors, font, radius, shadowSoft } from '@/constants/theme';
import { Booking, BookingStatus } from '@/constants/types';
import { formatCurrency, formatDateLong } from '@/utils/format';

const TABS: { label: string; value: BookingStatus }[] = [
  { label: 'Upcoming', value: 'upcoming' },
  { label: 'Completed', value: 'completed' },
  { label: 'Cancelled', value: 'cancelled' },
];

export default function BookingsScreen() {
  const router = useRouter();
  const { bookings, cancelBooking, showToast, notifications, refresh, influencers: INFLUENCERS, promotions: PROMOTIONS } = useApp();
  const [tab, setTab] = useState<BookingStatus>('upcoming');
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      void refresh().catch(() => {});
    }, [refresh]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refresh();
    } catch {
      showToast('Could not refresh bookings');
    } finally {
      setRefreshing(false);
    }
  };

  const openDeliveredReel = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      showToast('Could not open the reel link');
    }
  };

  const filtered = useMemo(() => bookings.filter((booking) => booking.status === tab), [bookings, tab]);
  const counts = useMemo(
    () => ({
      upcoming: bookings.filter((booking) => booking.status === 'upcoming').length,
      completed: bookings.filter((booking) => booking.status === 'completed').length,
      cancelled: bookings.filter((booking) => booking.status === 'cancelled').length,
    }),
    [bookings],
  );
  const unread = notifications.filter((item) => !item.read).length;

  return (
    <>
      <Screen
        contentStyle={{ paddingBottom: 28 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>YOUR CAMPAIGNS</Text>
            <Text style={styles.title}>My Bookings</Text>
          </View>
          <Pressable onPress={() => router.push('/notifications')} style={styles.bellButton}>
            <Bell size={19} color={colors.ink} />
            {unread > 0 ? <View style={styles.bellDot} /> : null}
          </Pressable>
        </View>
        <Text style={styles.subtitle}>Track shoots and manage your campaigns.</Text>

        <View style={styles.summaryStrip}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>{counts.upcoming}</Text>
            <Text style={styles.summaryLabel}>Upcoming</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>{counts.completed}</Text>
            <Text style={styles.summaryLabel}>Completed</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>
              {formatCurrency(
                bookings.filter((booking) => booking.status !== 'cancelled').reduce((sum, booking) => sum + booking.amount, 0),
                true,
              )}
            </Text>
            <Text style={styles.summaryLabel}>Total booked</Text>
          </View>
          <View style={styles.summaryBadge}>
            <CalendarDays size={14} color={colors.primary} />
          </View>
        </View>

        <View style={styles.tabs}>
          {TABS.map((item) => {
            const active = tab === item.value;
            return (
              <Pressable key={item.value} onPress={() => setTab(item.value)} style={[styles.tab, active && styles.tabActive]}>
                <Text style={[styles.tabText, active && styles.tabTextActive]}>{item.label}</Text>
                <View style={[styles.countPill, active && styles.countPillActive]}>
                  <Text style={[styles.countText, active && styles.countTextActive]}>{counts[item.value]}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        {filtered.length === 0 ? (
          <EmptyState
            icon={tab === 'cancelled' ? <CalendarX2 size={27} color={colors.primary} /> : <CalendarDays size={27} color={colors.primary} />}
            title={tab === 'upcoming' ? 'No upcoming shoots' : tab === 'completed' ? 'No completed bookings yet' : 'No cancelled bookings'}
            message={
              tab === 'upcoming'
                ? 'Book a creator and your next campaign will show up right here.'
                : tab === 'completed'
                  ? 'Once a shoot is complete, you’ll find it here with all the details.'
                  : 'Good news — you haven’t had to cancel any campaigns.'
            }
            actionLabel={tab === 'upcoming' ? 'Explore creators' : undefined}
            onAction={tab === 'upcoming' ? () => router.push('/explore') : undefined}
          />
        ) : (
          <View style={styles.list}>
            {filtered.map((booking) => {
              const influencer = INFLUENCERS.find((item) => item.id === booking.influencerId);
              const promotion = PROMOTIONS.find((item) => item.id === booking.promotionId);
              if (!influencer) return null;
              return (
                <View key={booking.id} style={styles.bookingCard}>
                  <View style={styles.cardTop}>
                    <StatusBadge status={booking.status} requestStatus={booking.requestStatus} />
                    <Text style={styles.bookingId}>{booking.id}</Text>
                  </View>

                  <Pressable
                    onPress={() => router.push({ pathname: '/booking/[id]', params: { id: booking.id } })}
                    style={styles.creatorRow}
                  >
                    <Avatar source={influencer.image} size={53} online={influencer.online} />
                    <View style={{ flex: 1 }}>
                      <View style={styles.nameRow}>
                        <Text style={styles.creatorName}>{influencer.name}</Text>
                        {influencer.verified ? <BadgeCheck size={14} color={colors.primary} fill={colors.primarySoft} /> : null}
                      </View>
                      <Text style={styles.promotionName}>{promotion?.name}</Text>
                      <Text style={styles.bookingMeta}>{influencer.city} · {influencer.followers} followers</Text>
                    </View>
                    <ChevronRight size={17} color={colors.mutedLight} />
                  </Pressable>

                  <View style={styles.infoBox}>
                    <View style={styles.infoRow}>
                      <CalendarDays size={13} color={colors.primary} />
                      <Text style={styles.infoText}>{formatDateLong(booking.date)}</Text>
                      <View style={styles.infoDot} />
                      <Clock3 size={13} color={colors.primary} />
                      <Text style={styles.infoText}>{booking.time}</Text>
                    </View>
                    <View style={styles.infoRow}>
                      <MapPin size={13} color={colors.muted} />
                      <Text style={styles.infoText} numberOfLines={1}>{booking.businessName}, {booking.city}</Text>
                    </View>
                  </View>
                  {booking.status === 'upcoming' && booking.requestStatus === 'accepted' && booking.otp ? (
                    <View style={styles.otpCard}>
                      <Text style={styles.otpLabel}>SHOOT COMPLETION OTP</Text>
                      <Text style={styles.otpCode}>{booking.otp}</Text>
                      <Text style={styles.otpHint}>Share with the creator after the shoot and reel are delivered.</Text>
                    </View>
                  ) : null}

                  {booking.status === 'completed' && booking.reelUrl ? (
                    <Pressable onPress={() => void openDeliveredReel(booking.reelUrl)} style={styles.reelCard}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.reelTitle}>Your delivered reel</Text>
                        <Text style={styles.reelLink} numberOfLines={2}>{booking.reelUrl}</Text>
                      </View>
                      <Navigation size={15} color={colors.primary} />
                    </Pressable>
                  ) : null}

                  {booking.status === 'completed' ? (
                    <View style={styles.reviewCard}>
                      <View style={styles.reviewCardTop}>
                        <View style={styles.reviewIcon}>
                          <Star size={15} color="#F59E0B" fill="#F59E0B" />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.reviewTitle}>
                            {booking.reviewed ? 'Thanks for your review!' : `How was ${influencer.name.split(' ')[0]}?`}
                          </Text>
                          <Text style={styles.reviewHint}>
                            {booking.reviewed
                              ? 'Your feedback helps other businesses choose a creator.'
                              : 'Rate your experience and help other businesses.'}
                          </Text>
                        </View>
                      </View>
                      {!booking.reviewed ? (
                        <Button
                          label="Rate this creator"
                          size="sm"
                          onPress={() => router.push({ pathname: '/booking/rate', params: { id: booking.id } })}
                          style={{ marginTop: 10 }}
                        />
                      ) : null}
                    </View>
                  ) : null}

                  <View style={styles.cardBottom}>
                    <Text style={styles.amount}>{formatCurrency(booking.amount)}</Text>
                    <View style={styles.actions}>
                      <Pressable
                        onPress={() => router.push({ pathname: '/booking/[id]', params: { id: booking.id } })}
                        style={styles.viewButton}
                      >
                        <Text style={styles.viewButtonText}>View Details</Text>
                      </Pressable>
                    </View>
                  </View>

                  {booking.status === 'upcoming' ? (
                    <Pressable onPress={() => setCancelTarget(booking)} style={styles.cancelLink}>
                      <Text style={styles.cancelText}>Cancel booking</Text>
                    </Pressable>
                  ) : null}
                </View>
              );
            })}
          </View>
        )}

        <View style={styles.bottomTip}>
          <Text style={styles.bottomTipText}>Open a booking to review its status and payment details.</Text>
        </View>
      </Screen>

      <BottomSheet
        visible={cancelTarget !== null}
        onClose={() => setCancelTarget(null)}
        title="Cancel this booking?"
        subtitle="This action can’t be undone."
        footer={
          <View style={styles.sheetFooter}>
            <Button label="Keep booking" variant="outline" onPress={() => setCancelTarget(null)} style={{ flex: 1 }} />
            <Button
              label="Yes, cancel"
              variant="danger"
              onPress={() => {
                if (!cancelTarget) return;
                const target = cancelTarget;
                void (async () => {
                  try {
                    const wasPaid = target.paid && target.paymentMethod !== 'after';
                    await cancelBooking(target.id);
                    showToast(wasPaid ? 'Booking cancelled and refund initiated' : 'Booking cancelled');
                    setCancelTarget(null);
                  } catch (error) {
                    showToast(error instanceof Error ? error.message : 'Unable to cancel booking');
                  }
                })();
              }}
              style={{ flex: 1 }}
            />
          </View>
        }
      >
        {cancelTarget ? (
          <View>
            <View style={styles.cancelSummary}>
              <CalendarX2 size={22} color={colors.danger} />
              <View style={{ flex: 1 }}>
                <Text style={styles.cancelSummaryTitle}>{cancelTarget.businessName}</Text>
                <Text style={styles.cancelSummaryText}>
                  {formatDateLong(cancelTarget.date)} · {cancelTarget.time}
                </Text>
              </View>
            </View>
            <View style={styles.cancelPolicy}>
              <X size={13} color={colors.danger} />
              <Text style={styles.cancelPolicyText}>
                The creator will be notified. Wallet payments are refunded to your wallet and online payments to the original payment method.
              </Text>
            </View>
          </View>
        ) : null}
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingTop: 14 },
  eyebrow: { fontFamily: font.bold, fontSize: 8.5, color: colors.primary, letterSpacing: 1.4, marginBottom: 3 },
  title: { fontFamily: font.extraBold, fontSize: 29, color: colors.ink, letterSpacing: -1 },
  bellButton: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.lineSoft, alignItems: 'center', justifyContent: 'center' },
  bellDot: { position: 'absolute', top: 8, right: 9, width: 7, height: 7, borderRadius: 4, backgroundColor: colors.danger, borderWidth: 1.5, borderColor: colors.white },
  subtitle: { fontFamily: font.regular, fontSize: 12, color: colors.muted, marginTop: 8, lineHeight: 18 },
  summaryStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.lg,
    paddingVertical: 13,
    paddingHorizontal: 14,
    marginTop: 17,
  },
  summaryItem: { flex: 1 },
  summaryValue: { fontFamily: font.extraBold, fontSize: 17, color: colors.primaryDeep, letterSpacing: -0.4 },
  summaryLabel: { fontFamily: font.medium, fontSize: 8.5, color: colors.muted, marginTop: 2 },
  summaryDivider: { width: 1, height: 27, backgroundColor: '#C7DDFB', marginHorizontal: 8 },
  summaryBadge: { width: 35, height: 35, borderRadius: 11, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  tabs: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: colors.surface, borderRadius: 11, padding: 3, marginTop: 18 },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 9, borderRadius: 9 },
  tabActive: { backgroundColor: colors.white, shadowColor: colors.ink, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 5, elevation: 1 },
  tabText: { fontFamily: font.semibold, fontSize: 10, color: colors.muted },
  tabTextActive: { color: colors.ink, fontFamily: font.bold },
  countPill: { minWidth: 18, height: 16, borderRadius: 8, backgroundColor: colors.line, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  countPillActive: { backgroundColor: colors.primarySoft },
  countText: { fontFamily: font.bold, fontSize: 7.5, color: colors.muted },
  countTextActive: { color: colors.primary },
  list: { marginTop: 14, gap: 10 },
  bookingCard: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    borderRadius: radius.lg,
    padding: 13,
    ...shadowSoft,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  bookingId: { fontFamily: font.medium, fontSize: 8.5, color: colors.mutedLight, letterSpacing: 0.2 },
  creatorRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  creatorName: { fontFamily: font.bold, fontSize: 13, color: colors.ink },
  promotionName: { fontFamily: font.medium, fontSize: 9.5, color: colors.primary, marginTop: 2 },
  bookingMeta: { fontFamily: font.regular, fontSize: 8.5, color: colors.muted, marginTop: 2 },
  infoBox: { backgroundColor: colors.surface, borderRadius: radius.sm, padding: 9, marginTop: 10, gap: 5 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  infoText: { fontFamily: font.medium, fontSize: 9.5, color: colors.inkSoft, flexShrink: 1 },
  otpCard: { marginTop: 10, padding: 11, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.primary, backgroundColor: colors.primarySoft },
  otpLabel: { fontFamily: font.bold, fontSize: 8, color: colors.primaryDark, letterSpacing: 0.6 },
  otpCode: { fontFamily: font.extraBold, fontSize: 23, letterSpacing: 5, color: colors.primaryDark, marginTop: 2 },
  otpHint: { fontFamily: font.regular, fontSize: 8.5, color: colors.body, marginTop: 2 },
  reelCard: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10, padding: 10, borderWidth: 1, borderColor: colors.success, backgroundColor: colors.successSoft, borderRadius: radius.sm },
  reelTitle: { fontFamily: font.bold, fontSize: 10, color: colors.ink },
  reelLink: { fontFamily: font.medium, fontSize: 8.5, color: colors.primaryDark, marginTop: 3 },
  reviewCard: { marginTop: 10, padding: 10, borderRadius: radius.sm, borderWidth: 1, borderColor: '#FDE68A', backgroundColor: '#FFFBEB' },
  reviewCardTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  reviewIcon: { width: 31, height: 31, borderRadius: 10, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  reviewTitle: { fontFamily: font.bold, fontSize: 10, color: colors.ink },
  reviewHint: { fontFamily: font.regular, fontSize: 8.5, lineHeight: 12, color: colors.muted, marginTop: 2 },
  infoDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: colors.mutedLight, marginHorizontal: 2 },
  cardBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 11 },
  amount: { fontFamily: font.extraBold, fontSize: 17, color: colors.ink, letterSpacing: -0.4 },
  actions: { flexDirection: 'row', gap: 6 },
  viewButton: {
    paddingHorizontal: 10,
    height: 33,
    borderRadius: 9,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewButtonText: { fontFamily: font.bold, fontSize: 9, color: colors.primary },
  chatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    height: 33,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: colors.line,
    justifyContent: 'center',
  },
  chatButtonText: { fontFamily: font.bold, fontSize: 9, color: colors.primary },
  cancelLink: { alignSelf: 'flex-end', paddingTop: 9 },
  cancelText: { fontFamily: font.medium, fontSize: 8.5, color: colors.danger },
  bottomTip: { alignItems: 'center', paddingTop: 20 },
  bottomTipText: { fontFamily: font.medium, fontSize: 8.5, color: colors.mutedLight },
  sheetFooter: { flexDirection: 'row', gap: 9 },
  cancelSummary: { flexDirection: 'row', alignItems: 'center', gap: 11, backgroundColor: colors.dangerSoft, borderRadius: radius.md, padding: 12 },
  cancelSummaryTitle: { fontFamily: font.bold, fontSize: 12, color: colors.ink },
  cancelSummaryText: { fontFamily: font.medium, fontSize: 9.5, color: colors.muted, marginTop: 3 },
  cancelPolicy: { flexDirection: 'row', alignItems: 'flex-start', gap: 7, marginTop: 13, paddingHorizontal: 3 },
  cancelPolicyText: { flex: 1, fontFamily: font.regular, fontSize: 10, lineHeight: 15, color: colors.muted },
});
