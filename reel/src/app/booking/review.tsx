/**
 * Booking step: review details and confirm/pay.
 */
import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Crypto from 'expo-crypto';
import {
  BadgeIndianRupee,
  Check,
  CreditCard,
  Info,
  Wallet,
} from 'lucide-react-native';
import { Button, Screen } from '@/components/ui';
import { BookingHeader, StepCaption } from '@/components/BookingFlow';
import { useApp } from '@/context/AppContext';
import { colors, font, radius } from '@/constants/theme';
import { formatCurrency, getPromotion, getPromotionPrice } from '@/utils/format';
import { checkoutErrorMessage, openRazorpayCheckout } from '@/services/payments';

export default function ReviewBookingScreen() {
  const router = useRouter();
  const {
    bookingDraft,
    confirmBooking,
    createBookingPayment,
    verifyBookingPayment,
    clearDraft,
    showToast,
    walletBalance,
    customerPaymentsEnabled,
    user,
    influencers: INFLUENCERS,
    promotions: PROMOTIONS,
  } = useApp();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [payment, setPayment] = useState<'after' | 'wallet' | 'online'>('after');
  const [paymentRequestKey] = useState(() => Crypto.randomUUID());
  const onlinePaymentsAvailable = customerPaymentsEnabled && Platform.OS !== 'web';

  if (!bookingDraft) {
    return (
      <Screen>
        <BookingHeader currentStep={2} steps={['Booking details', 'Payment']} />
        <Text style={{ fontFamily: font.bold, marginTop: 60, textAlign: 'center' }}>No booking in progress</Text>
        <Button label="Explore creators" onPress={() => router.replace('/explore')} style={{ marginTop: 20 }} />
      </Screen>
    );
  }

  const influencer = INFLUENCERS.find((item) => item.id === bookingDraft.influencerId);
  const promotion = PROMOTIONS.find((item) => item.id === bookingDraft.promotionId) ?? getPromotion('reel');
  const basePrice = influencer ? getPromotionPrice(influencer, promotion.id) : 0;
  const total = basePrice;
  const walletShort = payment === 'wallet' && walletBalance < total;

  const handleConfirm = async () => {
    if (!bookingDraft.date || !bookingDraft.time) {
      setError('Your shoot date or time is missing. Please go back and select both.');
      return;
    }
    if (!bookingDraft.businessName.trim() || !bookingDraft.address.trim()) {
      setError('Business details are incomplete. Go back and add the missing information.');
      return;
    }
    if (payment === 'wallet' && walletBalance < total) {
      setError(`Not enough wallet balance. Add ${formatCurrency(total - walletBalance)} to your wallet or choose another payment method.`);
      return;
    }
    setLoading(true);
    setError('');
    try {
      let booking;
      if (payment === 'online') {
        if (!onlinePaymentsAvailable) {
          throw new Error('Online payments are temporarily unavailable.');
        }
        const prepared = await createBookingPayment(paymentRequestKey);
        if (!prepared) throw new Error('Unable to create the booking payment.');
        booking = prepared.booking;
        if (prepared.payment) {
          let checkout;
          try {
            checkout = await openRazorpayCheckout(
              prepared.payment,
              { name: user.name, email: user.email, contact: user.phone },
              `Booking with ${influencer?.name || 'CreatorBook'}`,
            );
          } catch (caught) {
            throw new Error(checkoutErrorMessage(caught));
          }
          booking = await verifyBookingPayment(booking.id, {
            paymentId: checkout.razorpay_payment_id,
            signature: checkout.razorpay_signature,
          });
        }
      } else {
        booking = await confirmBooking(payment);
      }
      if (!booking) {
        setLoading(false);
        setError('Something went wrong. Please try again.');
        return;
      }
      setLoading(false);
      clearDraft();
      showToast(
        payment === 'after'
          ? 'Booking confirmed · pay after the shoot'
            : payment === 'wallet'
              ? 'Booking confirmed · paid from wallet'
              : 'Payment verified · booking request sent',
      );
      router.replace({ pathname: '/booking/success', params: { id: booking.id } });
    } catch (error) {
      setLoading(false);
      setError(error instanceof Error ? error.message : 'Unable to create booking');
    }
  };

  return (
    <Screen
      footer={
        <View style={styles.footerInner}>
          <View>
            <Text style={styles.footerLabel}>Total amount</Text>
            <Text style={styles.footerPrice}>{formatCurrency(total)}</Text>
          </View>
          <Button
            label="Confirm Booking"
            onPress={handleConfirm}
            loading={loading}
            fullWidth={false}
            style={{ flex: 1, marginLeft: 18 }}
            iconRight={!loading ? <Check size={17} color={colors.white} strokeWidth={2.6} /> : undefined}
          />
        </View>
      }
    >
      <BookingHeader currentStep={2} steps={['Booking details', 'Payment']} />
      <StepCaption
        step={2}
        totalSteps={2}
        title="Payment method"
        subtitle="Choose how you want to pay."
      />

      {error ? (
        <View style={styles.errorBox}>
          <Info size={15} color={colors.danger} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <View style={styles.paymentList}>
        <Pressable
          onPress={() => { setPayment('after'); setError(''); }}
          style={[styles.paymentCard, payment === 'after' && styles.paymentCardSelected]}
          accessibilityRole="radio"
          accessibilityState={{ checked: payment === 'after' }}
        >
          <View style={styles.paymentIcon}><BadgeIndianRupee size={17} color={colors.primary} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.paymentTitle}>Pay after the shoot</Text>
            <Text style={styles.paymentText}>No advance payment. Pay the creator directly after the shoot.</Text>
          </View>
          <View style={[styles.paymentRadio, payment === 'after' && styles.paymentRadioSelected]}>
            {payment === 'after' ? <View style={styles.paymentDot} /> : null}
          </View>
        </Pressable>
        <Pressable
          onPress={() => { setPayment('wallet'); setError(''); }}
          style={[styles.paymentCard, payment === 'wallet' && styles.paymentCardSelected]}
          accessibilityRole="radio"
          accessibilityState={{ checked: payment === 'wallet' }}
        >
          <View style={[styles.paymentIcon, { backgroundColor: colors.successSoft }]}><Wallet size={17} color={colors.success} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.paymentTitle}>CreatorBook Wallet</Text>
            <Text style={styles.paymentText}>
              {walletShort
                ? `Balance ${formatCurrency(walletBalance)} · Add ${formatCurrency(total - walletBalance)} more to pay from wallet`
                : `Pay ${formatCurrency(total)} from your wallet · Balance ${formatCurrency(walletBalance)}`}
            </Text>
          </View>
          <View style={[styles.paymentRadio, payment === 'wallet' && styles.paymentRadioSelected]}>
            {payment === 'wallet' ? <View style={styles.paymentDot} /> : null}
          </View>
        </Pressable>
        <Pressable
          disabled={!onlinePaymentsAvailable}
          onPress={() => { setPayment('online'); setError(''); }}
          style={[
            styles.paymentCard,
            payment === 'online' && styles.paymentCardSelected,
            !onlinePaymentsAvailable && { opacity: 0.55 },
          ]}
          accessibilityRole="radio"
          accessibilityState={{ checked: payment === 'online', disabled: !onlinePaymentsAvailable }}
        >
          <View style={[styles.paymentIcon, { backgroundColor: '#EEF2FF' }]}><CreditCard size={17} color="#4F46E5" /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.paymentTitle}>Pay online</Text>
            <Text style={styles.paymentText}>
              {onlinePaymentsAvailable
                ? `Pay ${formatCurrency(total)} now via Razorpay.`
                : 'Online payment is temporarily unavailable.'}
            </Text>
          </View>
          <View style={[styles.paymentRadio, payment === 'online' && styles.paymentRadioSelected]}>
            {payment === 'online' ? <View style={styles.paymentDot} /> : null}
          </View>
        </Pressable>
      </View>

    </Screen>
  );
}

const styles = StyleSheet.create({
  errorBox: {
    flexDirection: 'row',
    gap: 7,
    alignItems: 'flex-start',
    backgroundColor: colors.dangerSoft,
    padding: 11,
    borderRadius: radius.sm,
    marginBottom: 12,
  },
  errorText: { flex: 1, fontFamily: font.medium, fontSize: 10, lineHeight: 15, color: colors.danger },
  paymentList: { gap: 9, marginTop: 8 },
  paymentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 13,
    borderRadius: radius.md,
    borderWidth: 1.2,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  paymentCardSelected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  paymentIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paymentTitle: { fontFamily: font.bold, fontSize: 11.5, color: colors.ink },
  paymentText: { fontFamily: font.regular, fontSize: 9, lineHeight: 13, color: colors.muted, marginTop: 3 },
  paymentRadio: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  paymentRadioSelected: { borderColor: colors.primary },
  paymentDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
  footerInner: { flexDirection: 'row', alignItems: 'center', width: '100%', maxWidth: 480, alignSelf: 'center' },
  footerLabel: { fontFamily: font.medium, fontSize: 8.5, color: colors.muted },
  footerPrice: { fontFamily: font.extraBold, fontSize: 18, color: colors.ink, letterSpacing: -0.4, marginTop: 1 },
});
