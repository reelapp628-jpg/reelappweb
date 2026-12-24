/**
 * Booking step: pick date and time slot.
 */
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CalendarDays, ChevronRight, Clock3, Info, MapPin } from 'lucide-react-native';
import { Button, Screen } from '@/components/ui';
import { BookingHeader, StepCaption } from '@/components/BookingFlow';
import { Calendar } from '@/components/Calendar';
import { useApp } from '@/context/AppContext';
import { colors, font, radius, shadowSoft } from '@/constants/theme';
import { formatCurrency, formatDateLong, getPromotionPrice, toIsoDate } from '@/utils/format';

const TIME_SLOTS = [
  { label: '10:00 AM', available: true },
  { label: '11:00 AM', available: true },
  { label: '12:00 PM', available: true },
  { label: '02:00 PM', available: true },
  { label: '04:00 PM', available: true },
  { label: '06:00 PM', available: true },
];

export default function DateTimeScreen() {
  const router = useRouter();
  const { bookingDraft, updateDraft, showToast, influencers: INFLUENCERS, promotions: PROMOTIONS } = useApp();
  const [error, setError] = React.useState('');

  if (!bookingDraft) {
    return (
      <Screen>
        <BookingHeader currentStep={2} />
        <Text style={{ fontFamily: font.bold, marginTop: 60, textAlign: 'center' }}>No booking in progress</Text>
        <Button label="Explore creators" onPress={() => router.replace('/explore')} style={{ marginTop: 20 }} />
      </Screen>
    );
  }

  const influencer = INFLUENCERS.find((item) => item.id === bookingDraft.influencerId);
  const promotion = PROMOTIONS.find((item) => item.id === bookingDraft.promotionId) ?? PROMOTIONS[0];
  const price = influencer ? getPromotionPrice(influencer, promotion.id) : 0;

  const continueToReview = () => {
    if (!bookingDraft.date) {
      setError('Choose a date for the shoot');
      showToast('Choose a date to continue');
      return;
    }
    if (bookingDraft.date < toIsoDate(new Date())) {
      setError('Choose today or a future date for the shoot.');
      showToast('Choose a valid date to continue');
      return;
    }
    if (!bookingDraft.time) {
      setError('Choose an available time slot');
      showToast('Choose a time slot to continue');
      return;
    }
    setError('');
    router.push('/booking/review');
  };

  return (
    <Screen
      footer={
        <View style={styles.footerInner}>
          <View style={{ flex: 1 }}>
            <Text style={styles.footerLabel}>
              {bookingDraft.date && bookingDraft.time
                ? `${formatDateLong(bookingDraft.date)} · ${bookingDraft.time}`
                : 'Select date & time'}
            </Text>
            <Text style={styles.footerPrice}>{formatCurrency(price)}</Text>
          </View>
          <Button
            label="Review Booking"
            onPress={continueToReview}
            fullWidth={false}
            style={{ flex: 1, marginLeft: 14 }}
            iconRight={<ChevronRight size={17} color={colors.white} />}
          />
        </View>
      }
    >
      <BookingHeader currentStep={2} />
      <StepCaption
        step={2}
        title="Select date & time"
        subtitle={`Choose when ${influencer?.name.split(' ')[0] ?? 'your creator'} should visit your business.`}
      />

      <View style={styles.locationStrip}>
        <MapPin size={13} color={colors.primary} />
        <Text style={styles.locationStripText} numberOfLines={1}>
          Shoot at {bookingDraft.businessName} · {bookingDraft.city}
        </Text>
      </View>

      <View style={styles.calendarCard}>
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderIcon}><CalendarDays size={15} color={colors.primary} /></View>
          <Text style={styles.cardHeaderTitle}>Choose a date</Text>
          <View style={styles.durationPill}>
            <Clock3 size={10} color={colors.muted} />
            <Text style={styles.durationText}>{promotion.duration.replace(' on location', '').replace(' hours', ' hrs')}</Text>
          </View>
        </View>
        <Calendar
          selectedDate={bookingDraft.date}
          onSelectDate={(date) => {
            updateDraft({ date, time: '' });
            setError('');
          }}
        />
      </View>

      <View style={styles.calendarCard}>
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderIcon}><Clock3 size={15} color={colors.primary} /></View>
          <Text style={styles.cardHeaderTitle}>Available time slots</Text>
          <Text style={styles.slotDate}>
            {bookingDraft.date ? new Date(`${bookingDraft.date}T12:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : 'Pick date'}
          </Text>
        </View>
        <View style={styles.slotGrid}>
          {TIME_SLOTS.map((slot) => {
            const selected = bookingDraft.time === slot.label;
            return (
              <Pressable
                key={slot.label}
                disabled={!slot.available || !bookingDraft.date}
                onPress={() => {
                  updateDraft({ time: slot.label });
                  setError('');
                }}
                style={({ pressed }) => [
                  styles.slot,
                  selected && styles.slotSelected,
                  (!slot.available || !bookingDraft.date) && styles.slotDisabled,
                  pressed && slot.available && { opacity: 0.75 },
                ]}
              >
                <Text style={[styles.slotText, selected && styles.slotTextSelected, !slot.available && styles.slotTextDisabled]}>
                  {slot.label}
                </Text>
                <Text style={[styles.slotStatus, selected && { color: '#BFDBFE' }, !slot.available && styles.slotTextDisabled]}>
                  {!slot.available ? 'Booked' : selected ? 'Selected' : 'Available'}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {!bookingDraft.date ? (
          <Text style={styles.slotHint}>Select a date above to see accurate availability.</Text>
        ) : null}
      </View>

      {error ? (
        <View style={styles.errorBanner}>
          <Info size={14} color={colors.danger} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <View style={styles.noteRow}>
        <Info size={13} color={colors.primary} />
        <Text style={styles.noteText}>
          Choose a time slot for your request. The creator will be notified after you place the booking.
        </Text>
      </View>

      <View style={styles.summary}>
        <Text style={styles.summaryTitle}>Shoot summary</Text>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Creator</Text>
          <Text style={styles.summaryValue}>{influencer?.name}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Promotion</Text>
          <Text style={styles.summaryValue}>{promotion.name}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Duration</Text>
          <Text style={styles.summaryValue}>{promotion.duration}</Text>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  locationStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.sm,
    paddingHorizontal: 11,
    paddingVertical: 8,
    marginBottom: 12,
  },
  locationStripText: { flex: 1, fontFamily: font.medium, fontSize: 9.5, color: colors.primary },
  calendarCard: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    padding: 14,
    marginBottom: 12,
    ...shadowSoft,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  cardHeaderIcon: {
    width: 29,
    height: 29,
    borderRadius: 9,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeaderTitle: { fontFamily: font.bold, fontSize: 12.5, color: colors.ink, flex: 1 },
  durationPill: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: colors.surface, paddingHorizontal: 7, paddingVertical: 4, borderRadius: radius.full },
  durationText: { fontFamily: font.medium, fontSize: 8, color: colors.muted },
  slotDate: { fontFamily: font.bold, fontSize: 9.5, color: colors.primary },
  slotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  slot: {
    width: '31.8%',
    borderWidth: 1.2,
    borderColor: colors.line,
    borderRadius: radius.sm,
    paddingVertical: 9,
    alignItems: 'center',
    backgroundColor: colors.white,
  },
  slotSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  slotDisabled: { backgroundColor: colors.surface, borderColor: colors.lineSoft },
  slotText: { fontFamily: font.bold, fontSize: 11, color: colors.inkSoft },
  slotTextSelected: { color: colors.white },
  slotTextDisabled: { color: colors.mutedLight },
  slotStatus: { fontFamily: font.medium, fontSize: 7.5, color: colors.muted, marginTop: 2 },
  slotHint: { fontFamily: font.regular, fontSize: 9, color: colors.muted, marginTop: 9, textAlign: 'center' },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    padding: 10,
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.sm,
    marginBottom: 12,
  },
  errorText: { fontFamily: font.semibold, fontSize: 10, color: colors.danger },
  noteRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 7, marginVertical: 2 },
  noteText: { flex: 1, fontFamily: font.regular, fontSize: 9, lineHeight: 14, color: colors.muted },
  summary: {
    marginTop: 18,
    padding: 13,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    gap: 7,
  },
  summaryTitle: { fontFamily: font.bold, fontSize: 11.5, color: colors.ink, marginBottom: 2 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  summaryLabel: { fontFamily: font.regular, fontSize: 10, color: colors.muted },
  summaryValue: { fontFamily: font.semibold, fontSize: 10, color: colors.inkSoft, textAlign: 'right', flex: 1 },
  footerInner: { flexDirection: 'row', alignItems: 'center', width: '100%', maxWidth: 480, alignSelf: 'center' },
  footerLabel: { fontFamily: font.medium, fontSize: 8.5, color: colors.muted, maxWidth: 155 },
  footerPrice: { fontFamily: font.extraBold, fontSize: 18, color: colors.ink, letterSpacing: -0.4, marginTop: 1 },
});
