/**
 * Booking step: choose a promotion package.
 */
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Building2,
  CalendarDays,
  Camera,
  Check,
  ChevronRight,
  Clock3,
  MapPin,
  Phone,
  ShieldCheck,
} from 'lucide-react-native';
import { Avatar, Button, Input, Screen } from '@/components/ui';
import { BookingHeader } from '@/components/BookingFlow';
import { useApp } from '@/context/AppContext';
import { colors, font, radius, shadowSoft } from '@/constants/theme';
import { formatCurrency, getPromotion, getPromotionPrice, toIsoDate } from '@/utils/format';
import { isValidIndianMobile } from '@/utils/validation';

const TIME_SLOTS = ['10:00 AM', '11:00 AM', '12:00 PM', '02:00 PM', '04:00 PM', '06:00 PM'];
const INSTRUCTIONS_MAX = 600;

type FormErrors = {
  businessName?: string;
  phone?: string;
  address?: string;
  city?: string;
  instructions?: string;
};

export default function PromotionScreen() {
  const router = useRouter();
  const {
    bookingDraft,
    updateDraft,
    showToast,
    startBooking,
    influencers: INFLUENCERS,
    promotions: PROMOTIONS,
  } = useApp();
  const [errors, setErrors] = useState<FormErrors>({});

  const shootDates = useMemo(() => {
    const today = new Date();
    return Array.from({ length: 14 }, (_, index) => {
      const date = new Date(today);
      date.setDate(today.getDate() + 1 + index);
      return date;
    });
  }, []);

  if (!bookingDraft) {
    return (
      <Screen>
        <BookingHeader showProgress={false} />
        <View style={styles.missing}>
          <View style={styles.missingIcon}><Camera size={26} color={colors.primary} /></View>
          <Text style={styles.missingTitle}>Start with a creator</Text>
          <Text style={styles.missingText}>Choose an influencer first, then we’ll set up your booking.</Text>
          <Button
            label="Explore creators"
            onPress={() => router.replace('/explore')}
            style={{ marginTop: 18 }}
          />
        </View>
      </Screen>
    );
  }

  const influencer = INFLUENCERS.find((item) => item.id === bookingDraft.influencerId);
  if (!influencer) {
    startBooking(INFLUENCERS[0].id);
    return null;
  }

  const promotion = PROMOTIONS.find((item) => item.id === bookingDraft.promotionId) ?? getPromotion('reel');
  const basePrice = getPromotionPrice(influencer, promotion.id);

  const continueToPayment = () => {
    const next: FormErrors = {};
    if (bookingDraft.businessName.trim().length < 2) next.businessName = 'Enter your business name';
    else if (bookingDraft.businessName.trim().length > 120) next.businessName = 'Business name is too long';
    if (!bookingDraft.phone.trim()) next.phone = 'Enter your phone number';
    else if (!isValidIndianMobile(bookingDraft.phone)) next.phone = 'Enter a valid 10-digit mobile number';
    if (bookingDraft.address.trim().length < 8) next.address = 'Enter the complete business address';
    else if (bookingDraft.address.trim().length > 300) next.address = 'Address is too long';
    if (bookingDraft.city.trim().length < 2) next.city = 'Enter your city';
    else if (bookingDraft.city.trim().length > 60) next.city = 'City name is too long';
    if (bookingDraft.instructions.trim().length > INSTRUCTIONS_MAX) next.instructions = 'Instructions are too long';
    setErrors(next);
    if (Object.keys(next).length > 0) {
      showToast('Complete the business details to book');
      return;
    }
    if (!bookingDraft.date || !bookingDraft.time) {
      showToast('Pick a date and time slot');
      return;
    }
    if (bookingDraft.date < toIsoDate(new Date())) {
      setErrors({});
      showToast('Choose today or a future date for the shoot.');
      return;
    }
    router.push('/booking/review');
  };

  return (
    <Screen contentStyle={{ paddingBottom: 126 }} footer={
      <View style={styles.footerInner}>
        <View>
          <Text style={styles.footerLabel}>Booking total</Text>
          <Text style={styles.footerPrice}>{formatCurrency(basePrice)}</Text>
        </View>
        <Button
          label="Review & continue"
          onPress={continueToPayment}
          fullWidth={false}
          style={{ flex: 1, marginLeft: 16 }}
          iconRight={<ChevronRight size={17} color={colors.white} strokeWidth={2.5} />}
        />
      </View>
    }>
      <BookingHeader currentStep={1} steps={['Booking details', 'Payment']} />

      <View style={styles.heading}>
        <Text style={styles.eyebrow}>STEP 1 · BOOKING DETAILS</Text>
        <Text style={styles.title}>Book {influencer.name.split(' ')[0]}</Text>
        <Text style={styles.subtitle}>Check your business and shoot details. Choose payment on the next step.</Text>
      </View>

      <View style={styles.creatorCard}>
        <Avatar source={influencer.image} size={46} online={influencer.online} />
        <View style={{ flex: 1 }}>
          <Text style={styles.creatorName}>{influencer.name}</Text>
          <Text style={styles.creatorMeta}>{promotion.name} · {formatCurrency(basePrice)}</Text>
        </View>
        <View style={styles.verifiedPill}>
          <ShieldCheck size={12} color={colors.success} />
          <Text style={styles.verifiedText}>Verified</Text>
        </View>
      </View>

      <View style={styles.packageCard}>
        <View style={styles.packageTop}>
          <View style={styles.packageIcon}>
            <Camera size={18} color={colors.white} strokeWidth={1.9} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.packageName}>{promotion.name}</Text>
            <Text style={styles.packageSub}>Shoot · Edit · Post · {promotion.duration}</Text>
          </View>
        </View>
        <View style={styles.includesGrid}>
          {promotion.includes.map((item) => (
            <View key={item} style={styles.includeRow}>
              <Check size={11} color={colors.success} strokeWidth={2.8} />
              <Text style={styles.includeText}>{item}</Text>
            </View>
          ))}
        </View>
      </View>

      <Text style={styles.sectionLabel}>Business details</Text>
      <View style={styles.form}>
        <Input
          label="Business name"
          placeholder="e.g. Your Business Name"
          value={bookingDraft.businessName}
          onChangeText={(text) => {
            updateDraft({ businessName: text });
            setErrors((current) => ({ ...current, businessName: undefined }));
          }}
          icon={<Building2 size={17} color={colors.muted} />}
          error={errors.businessName}
        />
        <Input
          label="Phone number"
          placeholder="+91 98765 43210"
          value={bookingDraft.phone}
          onChangeText={(text) => {
            updateDraft({ phone: text });
            setErrors((current) => ({ ...current, phone: undefined }));
          }}
          icon={<Phone size={17} color={colors.muted} />}
          error={errors.phone}
          keyboardType="phone-pad"
          autoComplete="tel"
          maxLength={20}
        />
        <Input
          label="Complete business address"
          placeholder="Shop no., street, landmark..."
          value={bookingDraft.address}
          onChangeText={(text) => {
            updateDraft({ address: text });
            setErrors((current) => ({ ...current, address: undefined }));
          }}
          icon={<MapPin size={17} color={colors.muted} />}
          error={errors.address}
          multiline
        />
        <Input
          label="City"
          placeholder="Type your city"
          value={bookingDraft.city}
          onChangeText={(text) => {
            updateDraft({ city: text });
            setErrors((current) => ({ ...current, city: undefined }));
          }}
          icon={<MapPin size={16} color={colors.muted} />}
          error={errors.city}
        />
        <Input
          label="Note for creator (optional)"
          placeholder="Focus areas, offer details, parking info..."
          value={bookingDraft.instructions}
          onChangeText={(text) => {
            updateDraft({ instructions: text });
            setErrors((current) => ({ ...current, instructions: undefined }));
          }}
          multiline
          inputStyle={{ minHeight: 58 }}
          maxLength={INSTRUCTIONS_MAX}
          error={errors.instructions}
        />
      </View>

      <View style={styles.scheduleHeader}>
        <View style={styles.sectionTitleRow}>
          <CalendarDays size={15} color={colors.primary} />
          <Text style={styles.sectionTitle}>Shoot date</Text>
        </View>
        <Text style={styles.sectionHint}>Next 14 days</Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.dateStrip}
      >
        {shootDates.map((date) => {
          const iso = toIsoDate(date);
          const selected = bookingDraft.date === iso;
          return (
            <Pressable
              key={iso}
              onPress={() => updateDraft({ date: iso })}
              style={({ pressed }) => [
                styles.dateChip,
                selected && styles.dateChipSelected,
                pressed && { opacity: 0.8 },
              ]}
            >
              <Text style={[styles.dateWeekday, selected && styles.dateTextSelected]}>
                {date.toLocaleDateString('en-IN', { weekday: 'short' })}
              </Text>
              <Text style={[styles.dateDay, selected && styles.dateTextSelected]}>{date.getDate()}</Text>
              <Text style={[styles.dateMonth, selected && styles.dateTextSelected]}>
                {date.toLocaleDateString('en-IN', { month: 'short' })}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.scheduleHeader}>
        <View style={styles.sectionTitleRow}>
          <Clock3 size={15} color={colors.primary} />
          <Text style={styles.sectionTitle}>Time slot</Text>
        </View>
        <Text style={styles.sectionHint}>Arrival time</Text>
      </View>
      <View style={styles.slotRow}>
        {TIME_SLOTS.map((slot) => {
          const selected = bookingDraft.time === slot;
          return (
            <Pressable
              key={slot}
              onPress={() => updateDraft({ time: slot })}
              style={({ pressed }) => [
                styles.slot,
                selected && styles.slotSelected,
                pressed && { opacity: 0.8 },
              ]}
            >
              <Text style={[styles.slotText, selected && styles.slotTextSelected]}>{slot}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.nextStepHint}>
        <Text style={styles.nextStepText}>
          Next: review your booking and choose a payment method.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { marginTop: 20 },
  eyebrow: { fontFamily: font.bold, fontSize: 8.5, color: colors.primary, letterSpacing: 1.2 },
  title: { fontFamily: font.extraBold, fontSize: 24, color: colors.ink, letterSpacing: -0.8, marginTop: 5 },
  subtitle: { fontFamily: font.regular, fontSize: 11.5, color: colors.muted, lineHeight: 17, marginTop: 4 },
  creatorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 11,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    backgroundColor: colors.white,
    marginTop: 16,
    ...shadowSoft,
  },
  creatorName: { fontFamily: font.bold, fontSize: 13.5, color: colors.ink },
  creatorMeta: { fontFamily: font.medium, fontSize: 9.5, color: colors.muted, marginTop: 3 },
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.successSoft,
  },
  verifiedText: { fontFamily: font.bold, fontSize: 7.5, color: colors.success },
  packageCard: {
    marginTop: 10,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1.2,
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  packageTop: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  packageIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  packageName: { fontFamily: font.bold, fontSize: 12, color: colors.ink },
  packageSub: { fontFamily: font.medium, fontSize: 9, color: colors.muted, marginTop: 2 },
  includesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  includeRow: { width: '48.6%', flexDirection: 'row', alignItems: 'center', gap: 5 },
  includeText: { flex: 1, fontFamily: font.medium, fontSize: 8.5, color: colors.inkSoft },
  sectionLabel: {
    fontFamily: font.bold,
    fontSize: 12.5,
    color: colors.ink,
    marginTop: 22,
    marginBottom: 10,
    letterSpacing: -0.1,
  },
  form: { gap: 12 },
  scheduleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 22,
    marginBottom: 9,
  },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sectionTitle: { fontFamily: font.bold, fontSize: 12.5, color: colors.ink, letterSpacing: -0.1 },
  sectionHint: { fontFamily: font.medium, fontSize: 8.5, color: colors.muted },
  dateStrip: { gap: 7, paddingRight: 4 },
  dateChip: {
    width: 58,
    paddingVertical: 9,
    borderRadius: radius.sm,
    borderWidth: 1.2,
    borderColor: colors.line,
    backgroundColor: colors.white,
    alignItems: 'center',
  },
  dateChipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  dateWeekday: { fontFamily: font.medium, fontSize: 8.5, color: colors.muted },
  dateDay: { fontFamily: font.extraBold, fontSize: 17, color: colors.ink, marginTop: 1 },
  dateMonth: { fontFamily: font.medium, fontSize: 8, color: colors.muted, marginTop: 1 },
  dateTextSelected: { color: colors.white },
  slotRow: { flexDirection: 'row', gap: 7 },
  slot: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radius.sm,
    borderWidth: 1.2,
    borderColor: colors.line,
    backgroundColor: colors.white,
    alignItems: 'center',
  },
  slotSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  slotText: { fontFamily: font.bold, fontSize: 10.5, color: colors.inkSoft },
  slotTextSelected: { color: colors.white },
  nextStepHint: {
    marginTop: 18,
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
  },
  nextStepText: { fontFamily: font.medium, fontSize: 10, lineHeight: 15, color: colors.primary },
  footerInner: { flexDirection: 'row', alignItems: 'center', width: '100%', maxWidth: 480, alignSelf: 'center' },
  footerLabel: { fontFamily: font.medium, fontSize: 8.5, color: colors.muted },
  footerPrice: { fontFamily: font.extraBold, fontSize: 18, color: colors.ink, letterSpacing: -0.4, marginTop: 1 },
  missing: { alignItems: 'center', paddingTop: 80 },
  missingIcon: { width: 64, height: 64, borderRadius: 22, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  missingTitle: { fontFamily: font.bold, fontSize: 19, color: colors.ink, marginTop: 16 },
  missingText: { fontFamily: font.regular, fontSize: 12, color: colors.muted, textAlign: 'center', marginTop: 6, maxWidth: 280 },
});
