/**
 * Design tokens: colors, fonts, radii, shadows and gradients.
 */
import { Platform, TextStyle, ViewStyle } from 'react-native';

export const colors = {
  primary: '#2563EB',
  primaryDark: '#1D4ED8',
  primaryDeep: '#1E3A8A',
  primarySoft: '#EFF6FF',
  primarySoft2: '#DBEAFE',
  ink: '#0F172A',
  inkSoft: '#334155',
  body: '#475569',
  muted: '#64748B',
  mutedLight: '#94A3B8',
  line: '#E2E8F0',
  lineSoft: '#EEF2F7',
  background: '#FFFFFF',
  surface: '#F8FAFC',
  surfaceBlue: '#F5F9FF',
  success: '#16A34A',
  successSoft: '#DCFCE7',
  warning: '#F59E0B',
  warningSoft: '#FEF3C7',
  danger: '#EF4444',
  dangerSoft: '#FEE2E2',
  purple: '#7C3AED',
  purpleSoft: '#F3E8FF',
  white: '#FFFFFF',
  black: '#000000',
  overlay: 'rgba(15, 23, 42, 0.55)',
} as const;

export const font = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extraBold: 'PlusJakartaSans_800ExtraBold',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
} as const;

export const radius = {
  xs: 8,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  xxl: 28,
  full: 999,
} as const;

export const shadow: ViewStyle = Platform.select({
  ios: {
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
  },
  android: { elevation: 3 },
  default: {
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
  },
});

export const shadowSoft: ViewStyle = Platform.select({
  ios: {
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
  },
  android: { elevation: 2 },
  default: {
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
  },
});

export const typography: Record<string, TextStyle> = {
  display: {
    fontFamily: font.extraBold,
    fontSize: 30,
    lineHeight: 37,
    letterSpacing: -1,
    color: colors.ink,
  },
  h1: {
    fontFamily: font.extraBold,
    fontSize: 26,
    lineHeight: 33,
    letterSpacing: -0.7,
    color: colors.ink,
  },
  h2: {
    fontFamily: font.bold,
    fontSize: 21,
    lineHeight: 28,
    letterSpacing: -0.4,
    color: colors.ink,
  },
  h3: {
    fontFamily: font.bold,
    fontSize: 17,
    lineHeight: 23,
    letterSpacing: -0.2,
    color: colors.ink,
  },
  body: {
    fontFamily: font.regular,
    fontSize: 14,
    lineHeight: 21,
    color: colors.body,
  },
  bodyMedium: {
    fontFamily: font.medium,
    fontSize: 14,
    lineHeight: 21,
    color: colors.inkSoft,
  },
  label: {
    fontFamily: font.semibold,
    fontSize: 13,
    lineHeight: 18,
    color: colors.inkSoft,
  },
  caption: {
    fontFamily: font.medium,
    fontSize: 12,
    lineHeight: 17,
    color: colors.muted,
  },
  tiny: {
    fontFamily: font.medium,
    fontSize: 11,
    lineHeight: 15,
    color: colors.muted,
  },
};

export const layout = {
  screenPadding: 20,
  maxContentWidth: 480,
};
