/**
 * Design tokens: colors, fonts, spacing, radii, shadows and gradients.
 */
import { Platform, TextStyle, ViewStyle } from 'react-native';

export const colors = {
  primary: '#F05A28',
  primaryDark: '#D9471A',
  primaryDeep: '#A62F0E',
  primarySoft: '#FFF1E9',
  primarySoft2: '#FFE2D3',
  ink: '#17130F',
  inkSoft: '#3E362E',
  body: '#5F554A',
  muted: '#8C8175',
  mutedLight: '#B3A99D',
  line: '#EDE5DA',
  lineSoft: '#F5EFE7',
  background: '#FCFAF7',
  surface: '#FFFFFF',
  surfaceWarm: '#FAF5EE',
  dark: '#17130F',
  darkSoft: '#241E18',
  success: '#0E9F76',
  successSoft: '#E5F7F1',
  warning: '#C98A0A',
  warningSoft: '#FDF3DC',
  danger: '#D93A3A',
  dangerSoft: '#FDEAEA',
  gold: '#F5A524',
  goldSoft: '#FFF4D6',
  white: '#FFFFFF',
  overlay: 'rgba(23, 19, 15, 0.55)',
} as const;

export const gradients = {
  hero: ['#17130F', '#2B231C'] as const,
  brand: ['#F05A28', '#FF8A4C'] as const,
  success: ['#0E9F76', '#36C79A'] as const,
  warm: ['#FFF6EF', '#FDEBDD'] as const,
};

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
    shadowColor: '#5A3A22',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.09,
    shadowRadius: 22,
  },
  android: { elevation: 3 },
  default: {
    shadowColor: '#5A3A22',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.09,
    shadowRadius: 22,
  },
});

export const shadowSoft: ViewStyle = Platform.select({
  ios: {
    shadowColor: '#5A3A22',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
  },
  android: { elevation: 2 },
  default: {
    shadowColor: '#5A3A22',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
  },
});

export const typography: Record<string, TextStyle> = {
  display: {
    fontFamily: font.extraBold,
    fontSize: 32,
    lineHeight: 39,
    letterSpacing: -1.1,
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
  maxContentWidth: 520,
};

export const CATEGORY_EMOJI: Record<string, string> = {
  food: '🍜',
  fashion: '👗',
  fitness: '🏋️',
  beauty: '💄',
  electronics: '📱',
  travel: '✈️',
  business: '💼',
};
