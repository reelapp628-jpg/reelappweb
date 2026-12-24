/**
 * Booking success screen shown after confirmation.
 */
import React, { useEffect, useState } from 'react';
import { Animated, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  CalendarDays,
  Check,
  Clock3,
  MapPin,
  Share2,
  Sparkles,
  Ticket,
  X,
} from 'lucide-react-native';
import { Avatar, Button, Screen } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { colors, font, radius, shadow, shadowSoft } from '@/constants/theme';
import { formatCurrency, formatDateLong } from '@/utils/format';

export default function BookingSuccessScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { bookings, showToast, influencers: INFLUENCERS, promotions: PROMOTIONS } = useApp();
  const [scale] = useState(() => new Animated.Value(0.3));
  const [opacity] = useState(() => new Animated.Value(0));

  const booking = bookings.find((item) => item.id === id);
  const influencer = INFLUENCERS.find((item) => item.id === booking?.influencerId);
  const promotion = PROMOTIONS.find((item) => item.id === booking?.promotionId);

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, friction: 5, tension: 80, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 350, useNativeDriver: true }),
    ]).start();
  }, [opacity, scale]);

  if (!booking) {
    return (
      <Screen>
        <View style={styles.fallback}>
          <Text style={styles.fallbackTitle}>Booking confirmed</Text>
          <Text style={styles.fallbackText}>Your booking is safe in My Bookings.</Text>
          <Button label="Go to My Bookings" onPress={() => router.replace('/bookings')} style={{ marginTop: 18 }} />
        </View>
      </Screen>
    );
  }

  const paymentLabel =
    booking.paymentMethod === 'wallet'
      ? booking.paymentStatus === 'paid'
        ? 'Paid from CreatorBook Wallet'
        : 'CreatorBook Wallet'
      : booking.paymentMethod === 'online'
        ? booking.paymentStatus === 'paid'
          ? 'Paid online'
          : 'Online payment'
        : 'Pay after the shoot';

  const shareBooking = async () => {
    try {
      await Share.share({
        message: `CreatorBook booking ${booking.id}\n${influencer?.name} · ${promotion?.name}\n${formatDateLong(booking.date)} at ${booking.time}\nTotal ${formatCurrency(booking.amount)}`,
      });
    } catch {
      showToast('Sharing is unavailable right now');
    }
  };

  return (
    <Screen
      safeTop={false}
      contentStyle={{ paddingBottom: 115 }}
      footer={
        <View style={styles.footerInner}>
          <Button label="Go to My Bookings" onPress={() => router.replace('/bookings')} style={{ flex: 1 }} />
          <Button
            label="Share"
            variant="outline"
            onPress={shareBooking}
            fullWidth={false}
            style={{ width: 118 }}
            icon={<Share2 size={15} color={colors.primary} />}
          />
        </View>
      }
    >
      <StatusBar style="dark" />
      <View style={styles.topBar}>
        <Pressable onPress={() => router.replace('/bookings')} style={styles.closeButton}>
          <X size={19} color={colors.ink} />
        </Pressable>
        <Text style={styles.topTitle}>Booking Confirmed</Text>
        <View style={{ width: 38 }} />
      </View>

      <View style={styles.hero}>
        <View style={styles.confettiOne} />
        <View style={styles.confettiTwo} />
        <View style={styles.confettiThree} />
        <View style={styles.confettiFour} />
        <View style={styles.confettiFive} />
        <View style={styles.confettiSix} />
        <Animated.View style={[styles.checkOuter, { transform: [{ scale }], opacity }]}>
          <View style={styles.checkInner}>
            <Check size={38} color={colors.white} strokeWidth={3} />
          </View>
        </Animated.View>
        <Text style={styles.title}>Booking Confirmed!</Text>
        <Text style={styles.subtitle}>
          Your booking has been successfully placed. We’ll notify you as soon as {influencer?.name.split(' ')[0] ?? 'your creator'} confirms.
        </Text>
        <View style={styles.idPill}>
          <Ticket size={12} color={colors.primary} />
          <Text style={styles.idText}>Booking ID · {booking.id}</Text>
        </View>
      </View>

      <View style={styles.summaryCard}>
        <View style={styles.creatorRow}>
          <Avatar source={influencer?.image ?? INFLUENCERS[0].image} size={53} online={influencer?.online} />
          <View style={{ flex: 1 }}>
            <Text style={styles.creatorName}>{influencer?.name}</Text>
            <Text style={styles.creatorMeta}>{promotion?.name}</Text>
          </View>
          <Text style={styles.amount}>{formatCurrency(booking.amount)}</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.detailRow}>
          <View style={styles.detailIcon}><CalendarDays size={14} color={colors.primary} /></View>
          <View>
            <Text style={styles.detailLabel}>Shoot date</Text>
            <Text style={styles.detailValue}>{formatDateLong(booking.date)}</Text>
          </View>
        </View>
        <View style={styles.detailRow}>
          <View style={styles.detailIcon}><Clock3 size={14} color={colors.primary} /></View>
          <View>
            <Text style={styles.detailLabel}>Time slot</Text>
            <Text style={styles.detailValue}>{booking.time}</Text>
          </View>
        </View>
        <View style={styles.detailRow}>
          <View style={styles.detailIcon}><MapPin size={14} color={colors.primary} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.detailLabel}>Business location</Text>
            <Text style={styles.detailValue}>{booking.businessName}, {booking.city}</Text>
          </View>
        </View>
        <View style={styles.detailRow}>
          <View style={styles.detailIcon}><Sparkles size={14} color={colors.primary} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.detailLabel}>Payment</Text>
            <Text style={styles.detailValue}>{paymentLabel}</Text>
          </View>
        </View>
      </View>

      <Pressable onPress={shareBooking} style={styles.whatsNext}>
        <View style={styles.whatsNextIcon}><Sparkles size={16} color={colors.primary} /></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.whatsNextTitle}>What happens next?</Text>
          <Text style={styles.whatsNextText}>
            {influencer?.name.split(' ')[0]} usually confirms within {influencer?.responseTime.toLowerCase() ?? 'an hour'}. Track or cancel your request from My Bookings.
          </Text>
        </View>
      </Pressable>

    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12 },
  closeButton: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  topTitle: { fontFamily: font.bold, fontSize: 16, color: colors.ink },
  hero: { alignItems: 'center', paddingTop: 22 },
  checkOuter: {
    width: 94,
    height: 94,
    borderRadius: 47,
    backgroundColor: colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 17,
  },
  checkInner: {
    width: 69,
    height: 69,
    borderRadius: 35,
    backgroundColor: colors.success,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
  title: { fontFamily: font.extraBold, fontSize: 26, color: colors.ink, letterSpacing: -0.9 },
  subtitle: {
    fontFamily: font.regular,
    fontSize: 11.5,
    lineHeight: 17,
    color: colors.muted,
    textAlign: 'center',
    maxWidth: 320,
    marginTop: 7,
  },
  idPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.full,
    paddingHorizontal: 11,
    paddingVertical: 6,
    marginTop: 14,
  },
  idText: { fontFamily: font.bold, fontSize: 9.5, color: colors.primary },
  confettiOne: { position: 'absolute', width: 8, height: 8, borderRadius: 2, backgroundColor: '#F59E0B', top: 24, left: '24%', transform: [{ rotate: '24deg' }] },
  confettiTwo: { position: 'absolute', width: 6, height: 6, borderRadius: 3, backgroundColor: '#60A5FA', top: 63, right: '24%' },
  confettiThree: { position: 'absolute', width: 7, height: 7, borderRadius: 2, backgroundColor: '#34D399', top: 80, left: '16%', transform: [{ rotate: '-20deg' }] },
  confettiFour: { position: 'absolute', width: 5, height: 5, borderRadius: 3, backgroundColor: '#A78BFA', top: 112, right: '20%' },
  confettiFive: { position: 'absolute', width: 6, height: 6, borderRadius: 2, backgroundColor: '#FB7185', top: 8, right: '38%', transform: [{ rotate: '45deg' }] },
  confettiSix: { position: 'absolute', width: 5, height: 5, borderRadius: 3, backgroundColor: '#FBBF24', top: 108, left: '35%' },
  summaryCard: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    borderRadius: radius.lg,
    padding: 13,
    marginTop: 22,
    ...shadowSoft,
  },
  creatorRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  creatorName: { fontFamily: font.bold, fontSize: 13, color: colors.ink },
  creatorMeta: { fontFamily: font.medium, fontSize: 9.5, color: colors.muted, marginTop: 2 },
  amount: { fontFamily: font.extraBold, fontSize: 16, color: colors.ink, letterSpacing: -0.3 },
  divider: { height: 1, backgroundColor: colors.lineSoft, marginVertical: 11 },
  detailRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, marginTop: 8 },
  detailIcon: { width: 28, height: 28, borderRadius: 8, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  detailLabel: { fontFamily: font.medium, fontSize: 8.5, color: colors.muted },
  detailValue: { fontFamily: font.semibold, fontSize: 10.5, color: colors.inkSoft, marginTop: 1, lineHeight: 15 },
  whatsNext: {
    flexDirection: 'row',
    gap: 9,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    padding: 12,
    marginTop: 12,
  },
  whatsNextIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  whatsNextTitle: { fontFamily: font.bold, fontSize: 10.5, color: colors.ink },
  whatsNextText: { fontFamily: font.regular, fontSize: 9.5, lineHeight: 14, color: colors.body, marginTop: 3 },
  chatLink: { alignItems: 'center', paddingVertical: 17 },
  chatLinkText: { fontFamily: font.semibold, fontSize: 10.5, color: colors.primary },
  footerInner: { flexDirection: 'row', gap: 9, width: '100%', maxWidth: 480, alignSelf: 'center' },
  fallback: { alignItems: 'center', paddingTop: 100 },
  fallbackTitle: { fontFamily: font.extraBold, fontSize: 23, color: colors.ink },
  fallbackText: { fontFamily: font.regular, fontSize: 12, color: colors.muted, marginTop: 7 },
});
