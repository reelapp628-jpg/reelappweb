/**
 * Customer review form for a completed creator booking.
 */
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronLeft, Star } from 'lucide-react-native';
import { Avatar, Button, EmptyState, Screen } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { colors, font, radius } from '@/constants/theme';

export default function RateBookingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { bookings, influencers, submitBookingReview } = useApp();
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const booking = bookings.find((item) => item.id === id);
  const creator =
    influencers.find((item) => item.id === booking?.influencerId) ?? booking?.influencer;

  if (!booking || !creator) {
    return (
      <Screen>
        <EmptyState
          icon={<Star size={26} color={colors.primary} />}
          title="Booking not found"
          message="Open a completed booking from My Bookings to leave a review."
          actionLabel="Go to My Bookings"
          onAction={() => router.replace('/bookings')}
        />
      </Screen>
    );
  }

  if (booking.status !== 'completed' || booking.reviewed) {
    return (
      <Screen>
        <Pressable onPress={() => router.replace({ pathname: '/booking/[id]', params: { id: booking.id } })} style={styles.backButton}>
          <ChevronLeft size={19} color={colors.ink} />
          <Text style={styles.backText}>Booking details</Text>
        </Pressable>
        <View style={styles.alreadyCard}>
          <View style={styles.successIcon}><Star size={22} color="#F59E0B" fill="#F59E0B" /></View>
          <Text style={styles.title}>{booking.reviewed ? 'Review already submitted' : 'Booking not completed yet'}</Text>
          <Text style={styles.subtitle}>
            {booking.reviewed
              ? `Thank you for sharing your experience with ${creator.name}.`
              : 'You can review the creator after the booking is marked complete.'}
          </Text>
        </View>
      </Screen>
    );
  }

  const submit = async () => {
    const reviewText = text.trim();
    if (!rating) {
      setError('Please choose a star rating.');
      return;
    }
    if (reviewText.length < 3) {
      setError('Please write at least 3 characters about your experience.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await submitBookingReview(booking.id, rating, reviewText);
      router.replace({ pathname: '/booking/[id]', params: { id: booking.id } });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not submit your review. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen>
      <Pressable onPress={() => router.back()} style={styles.backButton}>
        <ChevronLeft size={19} color={colors.ink} />
        <Text style={styles.backText}>Back to booking</Text>
      </Pressable>

      <Text style={styles.eyebrow}>BOOKING COMPLETED</Text>
      <Text style={styles.title}>Rate your experience</Text>
      <Text style={styles.subtitle}>Your feedback helps other businesses find the right creator.</Text>

      <View style={styles.creatorCard}>
        <Avatar source={creator.image} size={50} />
        <View style={{ flex: 1 }}>
          <Text style={styles.creatorName}>{creator.name}</Text>
          <Text style={styles.creatorMeta}>{creator.handle} · {booking.businessName}</Text>
        </View>
      </View>

      <View style={styles.formCard}>
        <Text style={styles.fieldTitle}>How many stars would you give?</Text>
        <View style={styles.starsRow}>
          {[1, 2, 3, 4, 5].map((value) => (
            <Pressable
              key={value}
              accessibilityRole="button"
              accessibilityLabel={`${value} star${value === 1 ? '' : 's'}`}
              accessibilityState={{ selected: rating === value }}
              onPress={() => {
                setRating(value);
                setError('');
              }}
              hitSlop={5}
              style={styles.starButton}
            >
              <Star
                size={34}
                color={value <= rating ? '#F59E0B' : colors.line}
                fill={value <= rating ? '#F59E0B' : 'transparent'}
                strokeWidth={1.8}
              />
            </Pressable>
          ))}
        </View>
        <Text style={styles.ratingCaption}>
          {rating ? `${rating} out of 5 stars` : 'Tap a star to rate'}
        </Text>

        <Text style={[styles.fieldTitle, { marginTop: 23 }]}>Write a review</Text>
        <TextInput
          value={text}
          onChangeText={(value) => {
            setText(value);
            if (error) setError('');
          }}
          placeholder="What went well? Share a few details..."
          placeholderTextColor={colors.mutedLight}
          style={styles.reviewInput}
          multiline
          textAlignVertical="top"
          maxLength={800}
          accessibilityLabel="Write a review"
        />
        <Text style={styles.characterCount}>{text.length}/800</Text>
        {error ? <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text> : null}
      </View>

      <Button
        label="Submit review"
        onPress={() => void submit()}
        loading={submitting}
        disabled={submitting}
        style={{ marginTop: 17 }}
      />
      <Text style={styles.privacyHint}>Only customers with a completed booking can post a review.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  backButton: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 3, paddingVertical: 7, marginBottom: 18 },
  backText: { fontFamily: font.semibold, fontSize: 10.5, color: colors.inkSoft },
  eyebrow: { fontFamily: font.bold, fontSize: 9, letterSpacing: 1.1, color: colors.primary, marginBottom: 5 },
  title: { fontFamily: font.extraBold, fontSize: 23, letterSpacing: -0.5, color: colors.ink },
  subtitle: { fontFamily: font.regular, fontSize: 11, lineHeight: 17, color: colors.muted, marginTop: 5 },
  creatorCard: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 20, padding: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.lineSoft, backgroundColor: colors.white },
  creatorName: { fontFamily: font.bold, fontSize: 12, color: colors.ink },
  creatorMeta: { fontFamily: font.regular, fontSize: 9, color: colors.muted, marginTop: 3 },
  formCard: { marginTop: 14, padding: 15, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.lineSoft, backgroundColor: colors.white },
  fieldTitle: { fontFamily: font.bold, fontSize: 11, color: colors.ink },
  starsRow: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 14 },
  starButton: { padding: 2 },
  ratingCaption: { fontFamily: font.medium, fontSize: 9.5, color: colors.muted, textAlign: 'center', marginTop: 7 },
  reviewInput: { minHeight: 125, marginTop: 9, padding: 11, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, color: colors.ink, fontFamily: font.regular, fontSize: 11, lineHeight: 17 },
  characterCount: { fontFamily: font.regular, fontSize: 8.5, color: colors.muted, textAlign: 'right', marginTop: 4 },
  errorText: { fontFamily: font.medium, fontSize: 9.5, color: colors.danger, marginTop: 8 },
  privacyHint: { fontFamily: font.regular, fontSize: 8.5, lineHeight: 13, color: colors.muted, textAlign: 'center', marginTop: 9 },
  alreadyCard: { alignItems: 'center', padding: 24, marginTop: 28, borderRadius: radius.lg, backgroundColor: colors.surface },
  successIcon: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#FFFBEB', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
});
