/**
 * Booking flow chrome: header with step progress and shared booking step helpers.
 */
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronLeft, Check } from 'lucide-react-native';
import { colors, font } from '@/constants/theme';

const DEFAULT_STEPS = ['Service', 'Date & time', 'Review'];

export function BookingHeader({
  currentStep = 1,
  showProgress = true,
  steps = DEFAULT_STEPS,
}: {
  currentStep?: number;
  showProgress?: boolean;
  steps?: readonly string[];
}) {
  const router = useRouter();
  return (
    <View>
      <View style={styles.headerRow}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
          style={styles.backButton}
          hitSlop={8}
        >
          <ChevronLeft size={21} color={colors.ink} />
        </Pressable>
        <Text style={styles.headerTitle}>Book Your Promotion</Text>
        <View style={styles.backButtonGhost} />
      </View>
      {showProgress ? <View style={styles.progressCard}>
        {steps.map((step, index) => {
          const stepNumber = index + 1;
          const completed = stepNumber < currentStep;
          const active = stepNumber === currentStep;
          return (
            <React.Fragment key={step}>
              {index > 0 ? (
                <View style={[styles.connector, completed || active ? styles.connectorActive : null]} />
              ) : null}
              <View style={styles.stepWrap}>
                <View style={[styles.stepCircle, (completed || active) && styles.stepCircleActive]}>
                  {completed ? (
                    <Check size={12} color={colors.white} strokeWidth={3} />
                  ) : (
                    <Text style={[styles.stepNumber, active && { color: colors.white }]}>{stepNumber}</Text>
                  )}
                </View>
                <Text style={[styles.stepLabel, active && styles.stepLabelActive]}>{step}</Text>
              </View>
            </React.Fragment>
          );
        })}
      </View> : null}
    </View>
  );
}

export function StepCaption({
  step,
  title,
  subtitle,
  totalSteps = 3,
}: {
  step: number;
  title: string;
  subtitle: string;
  totalSteps?: number;
}) {
  return (
    <View style={styles.caption}>
      <Text style={styles.captionEyebrow}>STEP {step} OF {totalSteps}</Text>
      <Text style={styles.captionTitle}>{title}</Text>
      <Text style={styles.captionSubtitle}>{subtitle}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonGhost: { width: 38 },
  headerTitle: { fontFamily: font.bold, fontSize: 16, color: colors.ink, letterSpacing: -0.2 },
  progressCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
    marginTop: 17,
    paddingHorizontal: 8,
  },
  connector: {
    height: 2,
    flex: 1,
    backgroundColor: colors.line,
    marginTop: 13,
    marginHorizontal: 2,
  },
  connectorActive: { backgroundColor: colors.primary },
  stepWrap: { alignItems: 'center', width: 74 },
  stepCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1.2,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  stepNumber: { fontFamily: font.bold, fontSize: 11, color: colors.muted },
  stepLabel: { fontFamily: font.medium, fontSize: 8.5, color: colors.muted, marginTop: 4 },
  stepLabelActive: { fontFamily: font.bold, color: colors.primary },
  caption: { marginTop: 23, marginBottom: 15 },
  captionEyebrow: { fontFamily: font.bold, fontSize: 8.5, color: colors.primary, letterSpacing: 1.2 },
  captionTitle: { fontFamily: font.extraBold, fontSize: 24, color: colors.ink, letterSpacing: -0.8, marginTop: 5 },
  captionSubtitle: { fontFamily: font.regular, fontSize: 11.5, color: colors.muted, lineHeight: 17, marginTop: 5 },
});
