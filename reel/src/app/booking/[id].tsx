/**
 * Booking detail screen: status, schedule, payment and cancel/reschedule actions.
 */
import React, { useCallback, useState } from 'react';
import { Linking, Platform, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import {
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Copy,
  Headphones,
  MapPin,
  Navigation,
  RotateCcw,
  Share2,
  ShieldCheck,
  Star,
  Ticket,
  XCircle,
} from 'lucide-react-native';
import {
  Avatar,
  BottomSheet,
  Button,
  Divider,
  EmptyState,
  Screen,
  StatusBadge,
} from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { colors, font, radius, shadowSoft } from '@/constants/theme';
import { formatCurrency, formatDateLong } from '@/utils/format';
import { checkoutErrorMessage, openRazorpayCheckout } from '@/services/payments';

export default function BookingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const {
    bookings,
    cancelBooking,
    startBooking,
    refreshBooking,
    retryBookingPayment,
    verifyBookingPayment,
    showToast,
    user,
    customerPaymentsEnabled,
    influencers: INFLUENCERS,
    promotions: PROMOTIONS,
  } = useApp();
  const [cancelVisible, setCancelVisible] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [paying, setPaying] = useState(false);
  useFocusEffect(
    useCallback(() => {
      if (id) void refreshBooking(id).catch(() => {});
    }, [id, refreshBooking]),
  );

  const booking = bookings.find((item) => item.id === id);
  const influencer =
    INFLUENCERS.find((item) => item.id === booking?.influencerId) ?? booking?.influencer;
  const promotion = PROMOTIONS.find((item) => item.id === booking?.promotionId);

  if (!booking || !influencer) {
    return (
      <Screen>
        <EmptyState
          icon={<Ticket size={27} color={colors.primary} />}
          title="Booking not found"
          message="We couldn’t find this booking. It may have been removed."
          actionLabel="Go to My Bookings"
          onAction={() => router.replace('/bookings')}
        />
      </Screen>
    );
  }

  const confirmCancel = async () => {
    if (cancelling) return;
    setCancelling(true);
    const wasPaid = booking.paid && booking.paymentMethod !== 'after';
    try {
      await cancelBooking(booking.id);
      setCancelVisible(false);
      showToast(wasPaid ? 'Booking cancelled and refund initiated' : 'Booking cancelled');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Unable to cancel booking');
    } finally {
      setCancelling(false);
    }
  };

  const shareBooking = async () => {
    try {
      await Share.share({
        message: `CreatorBook booking ${booking.id}\n${influencer.name} · ${promotion?.name}\n${formatDateLong(booking.date)} at ${booking.time}`,
      });
    } catch {
      showToast('Sharing is unavailable');
    }
  };

  const openMaps = async () => {
    const query = encodeURIComponent(`${booking.businessName}, ${booking.address}, ${booking.city}`);
    try {
      await Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${query}`);
    } catch {
      showToast('Maps is unavailable on this device');
    }
  };

  const rebook = () => {
    startBooking(booking.influencerId, booking.promotionId);
    router.push('/booking/promotion');
  };

  const copyId = async () => {
    try {
      await Share.share({ message: `CreatorBook Booking ID: ${booking.id}` });
    } catch {
      showToast('Unable to share booking ID');
    }
  };
  const openDeliveredReel = async () => {
    if (!booking.reelUrl) return;
    try {
      await Linking.openURL(booking.reelUrl);
    } catch {
      showToast('Could not open the reel link');
    }
  };
  const retryPayment = async () => {
    if (paying || !customerPaymentsEnabled || Platform.OS === 'web') return;
    setPaying(true);
    try {
      const order = await retryBookingPayment(booking.id);
      const checkout = await openRazorpayCheckout(
        order,
        { name: user.name, email: user.email, contact: user.phone },
        `Booking with ${influencer.name}`,
      );
      await verifyBookingPayment(booking.id, {
        paymentId: checkout.razorpay_payment_id,
        signature: checkout.razorpay_signature,
      });
      showToast('Payment verified and booking request sent');
    } catch (error) {
      showToast(error instanceof Error ? error.message : checkoutErrorMessage(error));
    } finally {
      setPaying(false);
    }
  };

  const paymentMethodLabel =
    booking.paymentMethod === 'wallet'
      ? 'CreatorBook Wallet'
      : booking.paymentMethod === 'online'
        ? 'Online payment'
        : 'Pay after the shoot';
  const paymentPending =
    ['pending', 'refund_pending'].includes(booking.paymentStatus) && booking.status === 'upcoming';
  const paymentStatusText =
    booking.paymentStatus === 'refunded'
      ? booking.paymentMethod === 'online'
        ? 'Refunded to original payment method'
        : 'Refunded to CreatorBook wallet'
      : booking.paymentStatus === 'refund_pending'
        ? 'Refund processing with Razorpay'
        : booking.paymentStatus === 'refund_failed'
          ? 'Refund needs support review'
      : booking.paymentStatus === 'paid'
        ? booking.paymentMethod === 'after'
          ? 'Paid directly to creator'
          : `Paid via ${paymentMethodLabel}`
        : booking.status === 'cancelled'
          ? 'No payment charged'
          : booking.status === 'completed'
            ? 'Paid directly to creator'
            : booking.paymentMethod === 'after'
              ? 'Pay after the shoot'
              : 'Payment pending';

  const statusContent =
    booking.status === 'upcoming'
      ? booking.paymentMethod === 'online' && !booking.paid
        ? {
            icon: <Clock3 size={20} color={colors.primary} />,
            title: 'Payment not completed',
            text: 'Complete the secure payment to send this booking request to the creator.',
            tone: colors.primarySoft,
          }
        : booking.requestStatus === 'pending'
        ? {
            icon: <Clock3 size={20} color="#B45309" />,
            title: 'Waiting for creator approval',
            text: `${influencer.name} needs to accept your request for ${formatDateLong(booking.date)}.`,
            tone: colors.warningSoft,
          }
        : {
            icon: <CheckCircle2 size={20} color={colors.primary} />,
            title: 'Your shoot is confirmed',
            text: `${influencer.name} will visit your business on ${formatDateLong(booking.date)}.`,
            tone: colors.primarySoft,
          }
      : booking.status === 'completed'
        ? {
            icon: <ShieldCheck size={20} color={colors.success} />,
            title: 'Campaign completed',
            text: 'The content was delivered successfully. Ready for your next campaign?',
            tone: colors.successSoft,
          }
        : booking.requestStatus === 'declined'
          ? {
              icon: <XCircle size={20} color={colors.danger} />,
              title: 'Request declined',
              text: booking.declineReason || 'The creator could not take this booking. You can try another creator.',
              tone: colors.dangerSoft,
            }
          : {
              icon: <XCircle size={20} color={colors.danger} />,
              title: 'Booking cancelled',
              text: booking.cancellationReason || 'This campaign was cancelled. You can rebook the creator anytime.',
              tone: colors.dangerSoft,
            };

  return (
    <>
      <Screen
        footer={
          <View style={styles.footerInner}>
            {booking.status === 'upcoming' ? (
              <Button label="Cancel Booking" variant="danger" onPress={() => setCancelVisible(true)} />
            ) : (
              <Button label="Book Again" onPress={rebook} icon={<RotateCcw size={15} color={colors.white} />} />
            )}
          </View>
        }
      >
        <View style={styles.header}>
          <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))} style={styles.backButton}>
            <ChevronRight size={20} color={colors.ink} style={{ transform: [{ rotate: '180deg' }] }} />
          </Pressable>
          <Text style={styles.headerTitle}>Booking Details</Text>
          <Pressable onPress={shareBooking} style={styles.backButton}>
            <Share2 size={17} color={colors.ink} />
          </Pressable>
        </View>

        <View style={[styles.statusBanner, { backgroundColor: statusContent.tone }]}>
          <View style={styles.statusIcon}>{statusContent.icon}</View>
          <View style={{ flex: 1 }}>
            <Text style={styles.statusTitle}>{statusContent.title}</Text>
            <Text style={styles.statusText}>{statusContent.text}</Text>
          </View>
          <StatusBadge status={booking.status} requestStatus={booking.requestStatus} compact />
        </View>
        {booking.status === 'upcoming' && booking.requestStatus === 'accepted' && booking.otp ? (
          <View style={styles.otpCard}>
            <Text style={styles.otpTitle}>Your shoot completion OTP</Text>
            <Text style={styles.otpCode}>{booking.otp}</Text>
            <Text style={styles.otpHint}>Share this code with the creator after your shoot and reel are delivered.</Text>
          </View>
        ) : null}

        <View style={styles.idRow}>
          <View style={styles.idLeft}>
            <Ticket size={13} color={colors.muted} />
            <Text style={styles.idLabel}>Booking ID</Text>
            <Text style={styles.idValue}>{booking.id}</Text>
          </View>
          <Pressable onPress={copyId} style={styles.copyButton} hitSlop={8}>
            <Copy size={12} color={colors.primary} />
            <Text style={styles.copyText}>Share ID</Text>
          </Pressable>
        </View>

        <View style={styles.creatorCard}>
          <Avatar source={influencer.image} size={56} online={influencer.online} />
          <View style={{ flex: 1 }}>
            <View style={styles.nameRow}>
              <Text style={styles.creatorName}>{influencer.name}</Text>
              {influencer.verified ? <BadgeCheck size={15} color={colors.primary} fill={colors.primarySoft} /> : null}
            </View>
            <Text style={styles.creatorMeta}>{influencer.handle} · {influencer.city}</Text>
            <Text style={styles.creatorProjects}>{influencer.completedProjects} successful campaigns</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Campaign details</Text>
          <View style={styles.promoRow}>
            <View style={styles.promoIcon}><CalendarDays size={16} color={colors.primary} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.promoTitle}>{promotion?.name}</Text>
              <Text style={styles.promoMeta}>{promotion?.subtitle} · {promotion?.duration}</Text>
            </View>
          </View>
          <Divider style={{ marginVertical: 11 }} />
          <View style={styles.detailRow}>
            <CalendarDays size={14} color={colors.muted} />
            <View style={{ flex: 1 }}>
              <Text style={styles.detailLabel}>Date</Text>
              <Text style={styles.detailValue}>{formatDateLong(booking.date)}</Text>
            </View>
          </View>
          <View style={styles.detailRow}>
            <Clock3 size={14} color={colors.muted} />
            <View style={{ flex: 1 }}>
              <Text style={styles.detailLabel}>Time</Text>
              <Text style={styles.detailValue}>{booking.time}</Text>
            </View>
          </View>
          <View style={styles.detailRow}>
            <MapPin size={14} color={colors.muted} />
            <View style={{ flex: 1 }}>
              <Text style={styles.detailLabel}>Location</Text>
              <Text style={styles.detailValue}>{booking.businessName}, {booking.address}, {booking.city}</Text>
            </View>
          </View>
          <Pressable onPress={openMaps} style={styles.directionsButton}>
            <Navigation size={13} color={colors.primary} />
            <Text style={styles.directionsText}>Get directions</Text>
          </Pressable>
          {booking.instructions ? (
            <View style={styles.instructions}>
              <Text style={styles.instructionsLabel}>Your instructions</Text>
              <Text style={styles.instructionsText}>{booking.instructions}</Text>
            </View>
          ) : null}
        </View>
        {booking.status === 'completed' && booking.reelUrl ? (
          <Pressable onPress={openDeliveredReel} style={styles.reelCard}>
            <View style={{ flex: 1 }}>
              <Text style={styles.reelTitle}>Your delivered reel</Text>
              <Text style={styles.reelLink} numberOfLines={2}>{booking.reelUrl}</Text>
            </View>
            <Navigation size={16} color={colors.primary} />
          </Pressable>
        ) : null}
        {booking.status === 'completed' ? (
          <View style={styles.reviewCard}>
            <View style={styles.reviewCardTop}>
              <View style={styles.reviewIcon}><Star size={17} color="#F59E0B" fill="#F59E0B" /></View>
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
                style={{ marginTop: 11 }}
              />
            ) : null}
          </View>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Payment summary</Text>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>{promotion?.name}</Text>
            <Text style={styles.priceValue}>{formatCurrency(booking.basePrice)}</Text>
          </View>
          {booking.platformFee > 0 ? (
            <View style={styles.priceRow}>
              <Text style={styles.priceLabel}>Platform fee</Text>
              <Text style={styles.priceValue}>{formatCurrency(booking.platformFee)}</Text>
            </View>
          ) : null}
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Payment method</Text>
            <Text style={styles.priceValue}>{paymentMethodLabel}</Text>
          </View>
          <Divider style={{ marginVertical: 9 }} />
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>{formatCurrency(booking.amount)}</Text>
          </View>
          <View style={styles.paymentStatus}>
            {paymentPending ? (
              <Clock3 size={12} color={colors.primary} />
            ) : (
              <CheckCircle2 size={12} color={colors.success} />
            )}
            <Text style={[styles.paymentStatusText, paymentPending && { color: colors.primary }]}>
              {paymentStatusText}
            </Text>
          </View>
          {booking.paymentReference && booking.paymentReference !== 'CASH' && booking.paymentStatus === 'paid' ? (
            <Text style={styles.paymentReference}>Ref: {booking.paymentReference}</Text>
          ) : null}
          {booking.paymentMethod === 'online' &&
          booking.paymentStatus === 'pending' &&
          booking.status === 'upcoming' ? (
            <Button
              label={paying ? 'Opening secure checkout…' : 'Complete online payment'}
              onPress={() => void retryPayment()}
              loading={paying}
              disabled={!customerPaymentsEnabled || Platform.OS === 'web'}
              size="sm"
              style={{ marginTop: 12 }}
            />
          ) : null}
        </View>

        {booking.status === 'cancelled' ? (
          <View style={styles.cancelledNote}>
            <XCircle size={15} color={colors.danger} />
            <Text style={styles.cancelledText}>
              {booking.refunded
                ? booking.paymentMethod === 'online'
                  ? 'This booking was cancelled and the online refund has been processed to the original payment method.'
                  : 'This booking was cancelled and your payment has been refunded to your CreatorBook wallet.'
                : booking.paymentStatus === 'refund_pending'
                  ? 'This booking was cancelled. Your online refund is processing.'
                  : booking.paymentStatus === 'refund_failed'
                    ? 'This booking was cancelled. The online refund needs support review.'
                : 'This booking was cancelled. No payment was charged.'}
            </Text>
          </View>
        ) : null}

        <Pressable onPress={() => router.push('/help')} style={styles.helpRow}>
          <View style={styles.helpIcon}><Headphones size={15} color={colors.primary} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.helpTitle}>Need help with this booking?</Text>
            <Text style={styles.helpText}>Our support team is here for you.</Text>
          </View>
          <ChevronRight size={16} color={colors.mutedLight} />
        </Pressable>
      </Screen>

      <BottomSheet
        visible={cancelVisible}
        onClose={() => setCancelVisible(false)}
        title="Cancel this booking?"
        subtitle="Your creator will be notified immediately."
        footer={
          <View style={styles.sheetFooter}>
            <Button label="Keep booking" variant="outline" onPress={() => setCancelVisible(false)} disabled={cancelling} style={{ flex: 1 }} />
            <Button
              label="Yes, cancel"
              variant="danger"
              loading={cancelling}
              onPress={() => void confirmCancel()}
              style={{ flex: 1 }}
            />
          </View>
        }
      >
        <View style={styles.cancelSummary}>
          <CalendarDays size={20} color={colors.danger} />
          <View>
            <Text style={styles.cancelSummaryTitle}>{formatDateLong(booking.date)} · {booking.time}</Text>
            <Text style={styles.cancelSummaryText}>{influencer.name} · {promotion?.name}</Text>
          </View>
        </View>
        <Text style={styles.cancelPolicyText}>
          The creator will be notified. Paid bookings are refunded automatically—wallet payments to your wallet and online payments to the original method.
        </Text>
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 10, marginBottom: 16 },
  backButton: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: font.bold, fontSize: 16, color: colors.ink },
  statusBanner: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, padding: 12, borderRadius: radius.md },
  statusIcon: { paddingTop: 1 },
  statusTitle: { fontFamily: font.bold, fontSize: 11.5, color: colors.ink },
  statusText: { fontFamily: font.regular, fontSize: 9.5, lineHeight: 14, color: colors.body, marginTop: 3 },
  otpCard: { marginTop: 12, padding: 14, borderRadius: radius.md, backgroundColor: colors.primarySoft, borderWidth: 1, borderColor: colors.primary },
  otpTitle: { fontFamily: font.bold, fontSize: 11, color: colors.ink },
  otpCode: { fontFamily: font.extraBold, fontSize: 28, letterSpacing: 6, color: colors.primaryDark, marginTop: 5 },
  otpHint: { fontFamily: font.regular, fontSize: 9.5, lineHeight: 14, color: colors.body, marginTop: 3 },
  idRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  idLeft: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  idLabel: { fontFamily: font.medium, fontSize: 8.5, color: colors.muted },
  idValue: { fontFamily: font.bold, fontSize: 9.5, color: colors.inkSoft },
  copyButton: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  copyText: { fontFamily: font.semibold, fontSize: 8.5, color: colors.primary },
  creatorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    marginTop: 13,
    ...shadowSoft,
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  creatorName: { fontFamily: font.bold, fontSize: 14, color: colors.ink },
  creatorMeta: { fontFamily: font.medium, fontSize: 9.5, color: colors.muted, marginTop: 2 },
  creatorProjects: { fontFamily: font.medium, fontSize: 8.5, color: colors.success, marginTop: 3 },
  chatIcon: { width: 36, height: 36, borderRadius: 11, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  card: {
    marginTop: 13,
    padding: 13,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    borderRadius: radius.lg,
    backgroundColor: colors.white,
  },
  cardTitle: { fontFamily: font.bold, fontSize: 12.5, color: colors.ink, marginBottom: 10 },
  promoRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  promoIcon: { width: 35, height: 35, borderRadius: 10, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  promoTitle: { fontFamily: font.semibold, fontSize: 11.5, color: colors.ink },
  promoMeta: { fontFamily: font.regular, fontSize: 9, color: colors.muted, marginTop: 2 },
  detailRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 9 },
  detailLabel: { fontFamily: font.medium, fontSize: 8.5, color: colors.muted },
  detailValue: { fontFamily: font.semibold, fontSize: 10.5, color: colors.inkSoft, marginTop: 1, lineHeight: 15 },
  directionsButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, marginTop: 12, paddingVertical: 8, borderRadius: 8, backgroundColor: colors.primarySoft },
  directionsText: { fontFamily: font.bold, fontSize: 9, color: colors.primary },
  instructions: { marginTop: 11, backgroundColor: colors.surface, borderRadius: radius.sm, padding: 9 },
  instructionsLabel: { fontFamily: font.bold, fontSize: 8.5, color: colors.ink },
  instructionsText: { fontFamily: font.regular, fontSize: 9.5, lineHeight: 14, color: colors.body, marginTop: 3 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 7 },
  priceLabel: { fontFamily: font.regular, fontSize: 10, color: colors.muted, flex: 1 },
  priceValue: { fontFamily: font.semibold, fontSize: 10, color: colors.inkSoft },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { fontFamily: font.bold, fontSize: 12, color: colors.ink },
  totalValue: { fontFamily: font.extraBold, fontSize: 18, color: colors.ink, letterSpacing: -0.3 },
  paymentStatus: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 9 },
  paymentStatusText: { fontFamily: font.medium, fontSize: 8.5, color: colors.success },
  paymentReference: { fontFamily: font.regular, fontSize: 8, color: colors.muted, marginTop: 3 },
  reelCard: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 13, padding: 13, borderWidth: 1, borderColor: colors.success, backgroundColor: colors.successSoft, borderRadius: radius.lg },
  reelTitle: { fontFamily: font.bold, fontSize: 11, color: colors.ink },
  reelLink: { fontFamily: font.medium, fontSize: 9, color: colors.primaryDark, marginTop: 4 },
  reviewCard: { marginTop: 13, padding: 13, borderRadius: radius.lg, borderWidth: 1, borderColor: '#FDE68A', backgroundColor: '#FFFBEB' },
  reviewCardTop: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  reviewIcon: { width: 35, height: 35, borderRadius: 11, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  reviewTitle: { fontFamily: font.bold, fontSize: 11, color: colors.ink },
  reviewHint: { fontFamily: font.regular, fontSize: 9, lineHeight: 13, color: colors.muted, marginTop: 3 },
  cancelledNote: { flexDirection: 'row', alignItems: 'flex-start', gap: 7, backgroundColor: colors.dangerSoft, padding: 11, borderRadius: radius.sm, marginTop: 13 },
  cancelledText: { flex: 1, fontFamily: font.regular, fontSize: 9.5, lineHeight: 14, color: colors.danger },
  helpRow: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 17, padding: 12, backgroundColor: colors.surface, borderRadius: radius.md },
  helpIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  helpTitle: { fontFamily: font.semibold, fontSize: 10.5, color: colors.ink },
  helpText: { fontFamily: font.regular, fontSize: 8.5, color: colors.muted, marginTop: 2 },
  footerInner: { flexDirection: 'row', gap: 9, width: '100%', maxWidth: 480, alignSelf: 'center' },
  sheetFooter: { flexDirection: 'row', gap: 9 },
  cancelSummary: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, backgroundColor: colors.dangerSoft, borderRadius: radius.md },
  cancelSummaryTitle: { fontFamily: font.bold, fontSize: 11, color: colors.ink },
  cancelSummaryText: { fontFamily: font.regular, fontSize: 9.5, color: colors.muted, marginTop: 3 },
  cancelPolicyText: { fontFamily: font.regular, fontSize: 10, lineHeight: 15, color: colors.muted, marginTop: 12, paddingHorizontal: 3 },
});
