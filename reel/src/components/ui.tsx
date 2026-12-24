/**
 * Core UI kit: text, screen shells, buttons, inputs, sheets, states and more.
 */
import React, { ReactNode, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TextInputProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { Image, ImageSource } from 'expo-image';
import { useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BriefcaseBusiness,
  ChevronLeft,
  ChevronRight,
  Check,
  Dumbbell,
  Eye,
  EyeOff,
  Laptop,
  LucideIcon,
  Plane,
  Play,
  Search,
  Shirt,
  Sparkles,
  Star,
  UtensilsCrossed,
  X,
} from 'lucide-react-native';
import { colors, font, layout, radius, shadowSoft, typography } from '@/constants/theme';
import { Category } from '@/constants/types';

/* ---------------------------------- Logo --------------------------------- */
export function Logo({
  size = 24,
  light = false,
  markOnly = false,
}: {
  size?: number;
  light?: boolean;
  markOnly?: boolean;
}) {
  const mark = Math.round(size * 1.35);
  return (
    <View style={styles.logoRow}>
      <View
        style={[
          styles.logoMark,
          { width: mark, height: mark, borderRadius: mark * 0.3 },
          light && { backgroundColor: colors.white },
        ]}
      >
        <Play
          size={mark * 0.42}
          color={light ? colors.primary : colors.white}
          fill={light ? colors.primary : colors.white}
          strokeWidth={1}
          style={{ marginLeft: 2 }}
        />
        <Sparkles
          size={mark * 0.27}
          color={light ? colors.primary : colors.white}
          fill={light ? colors.primary : colors.white}
          strokeWidth={0}
          style={styles.logoStar}
        />
      </View>
      {!markOnly ? (
        <Text style={[styles.logoWord, { fontSize: size }, light && { color: colors.white }]}>
          Creator<Text style={light ? { color: '#BFDBFE' } : { color: colors.primary }}>Book</Text>
        </Text>
      ) : null}
    </View>
  );
}

/* --------------------------------- Screen -------------------------------- */
export function Screen({
  children,
  scroll = true,
  footer,
  contentStyle,
  padded = true,
  background = colors.background,
  refreshControl,
  safeTop = true,
}: {
  children: ReactNode;
  scroll?: boolean;
  footer?: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  padded?: boolean;
  background?: string;
  refreshControl?: React.ReactElement;
  safeTop?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const body = (
    <View style={[styles.screenBody, { paddingHorizontal: padded ? layout.screenPadding : 0 }]}>
      {children}
    </View>
  );

  const content = (
    <View style={[styles.screen, { backgroundColor: background }]}>
      {scroll ? (
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: footer ? 24 : insets.bottom + 28 },
            contentStyle,
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={refreshControl}
        >
          {body}
        </ScrollView>
      ) : (
        <View style={styles.flex}>{body}</View>
      )}
      {footer ? (
        <View
          style={[
            styles.footer,
            { paddingBottom: Math.max(insets.bottom, 12) },
          ]}
        >
          {footer}
        </View>
      ) : null}
    </View>
  );

  if (!safeTop) return content;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: background }} edges={['top']}>
      {content}
    </SafeAreaView>
  );
}

/* --------------------------------- Header -------------------------------- */
export function AppHeader({
  title,
  subtitle,
  onBack,
  right,
  transparent = false,
  close = false,
  centered = true,
}: {
  title?: string;
  subtitle?: string;
  onBack?: () => void;
  right?: ReactNode;
  transparent?: boolean;
  close?: boolean;
  centered?: boolean;
}) {
  const router = useRouter();
  return (
    <View style={[styles.header, transparent && styles.headerTransparent]}>
      <View style={styles.headerSide}>
        <Pressable
          onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')))}
          hitSlop={10}
          style={({ pressed }) => [styles.headerButton, pressed && styles.pressed]}
          accessibilityLabel={close ? 'Close' : 'Go back'}
        >
          {close ? (
            <X size={19} color={colors.ink} strokeWidth={2.2} />
          ) : (
            <ChevronLeft size={22} color={colors.ink} strokeWidth={2.2} />
          )}
        </Pressable>
      </View>
      <View style={[styles.headerCenter, !centered && styles.headerCenterLeft]}>
        {title ? (
          <Text style={[styles.headerTitle, !centered && styles.headerTitleLeft]} numberOfLines={1}>
            {title}
          </Text>
        ) : null}
        {subtitle ? (
          <Text style={[styles.headerSubtitle, !centered && styles.headerTitleLeft]} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View style={[styles.headerSide, styles.headerRight]}>{right}</View>
    </View>
  );
}

/* --------------------------------- Button -------------------------------- */
type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'dark' | 'danger';

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'lg',
  icon,
  iconRight,
  loading = false,
  disabled = false,
  fullWidth = true,
  style,
  textStyle,
  accessibilityLabel,
}: {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  icon?: ReactNode;
  iconRight?: ReactNode;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
}) {
  const isDisabled = disabled || loading;
  const variantStyle: ViewStyle =
    variant === 'primary'
      ? { backgroundColor: colors.primary }
      : variant === 'secondary'
        ? { backgroundColor: colors.primarySoft }
        : variant === 'outline'
          ? { backgroundColor: colors.white, borderWidth: 1.2, borderColor: colors.line }
          : variant === 'ghost'
            ? { backgroundColor: 'transparent' }
            : variant === 'dark'
              ? { backgroundColor: colors.ink }
              : { backgroundColor: colors.danger };
  const textColor =
    variant === 'primary' || variant === 'dark' || variant === 'danger'
      ? colors.white
      : variant === 'ghost'
        ? colors.primary
        : colors.primary;
  const height = size === 'lg' ? 54 : size === 'md' ? 46 : 38;
  const fontSize = size === 'lg' ? 15 : size === 'md' ? 14 : 12.5;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={isDisabled ? undefined : onPress}
      style={({ pressed }) => [
        styles.button,
        variantStyle,
        { height, paddingHorizontal: size === 'sm' ? 14 : 20 },
        fullWidth && styles.fullWidth,
        variant === 'primary' && !isDisabled && styles.buttonPrimaryShadow,
        pressed && !isDisabled && styles.buttonPressed,
        isDisabled && styles.buttonDisabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        <>
          {icon}
          <Text
            style={[
              styles.buttonText,
              { color: textColor, fontSize },
              icon ? { marginLeft: 7 } : null,
              textStyle,
            ]}
            numberOfLines={1}
          >
            {label}
          </Text>
          {iconRight ? <View style={{ marginLeft: 7 }}>{iconRight}</View> : null}
        </>
      )}
    </Pressable>
  );
}

/* --------------------------------- Input --------------------------------- */
export function Input({
  label,
  error,
  icon,
  right,
  secure = false,
  containerStyle,
  inputStyle,
  multiline,
  ...props
}: TextInputProps & {
  label?: string;
  error?: string;
  icon?: ReactNode;
  right?: ReactNode;
  secure?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
}) {
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  return (
    <View style={containerStyle}>
      {label ? <Text style={styles.inputLabel}>{label}</Text> : null}
      <View
        style={[
          styles.inputWrap,
          multiline && styles.inputWrapMultiline,
          focused && styles.inputWrapFocused,
          error ? styles.inputWrapError : null,
        ]}
      >
        {icon ? <View style={styles.inputIcon}>{icon}</View> : null}
        <TextInput
          placeholderTextColor={colors.mutedLight}
          {...props}
          multiline={multiline}
          secureTextEntry={secure && !revealed}
          onFocus={(event) => {
            setFocused(true);
            props.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            props.onBlur?.(event);
          }}
          style={[
            styles.input,
            multiline && styles.inputMultiline,
            icon ? styles.inputWithIcon : null,
            inputStyle,
          ]}
          textAlignVertical={multiline ? 'top' : 'center'}
        />
        {secure ? (
          <Pressable
            onPress={() => setRevealed((current) => !current)}
            hitSlop={8}
            style={styles.inputRightIcon}
            accessibilityLabel={revealed ? 'Hide password' : 'Show password'}
          >
            {revealed ? (
              <EyeOff size={18} color={colors.muted} />
            ) : (
              <Eye size={18} color={colors.muted} />
            )}
          </Pressable>
        ) : right ? (
          <View style={styles.inputRightIcon}>{right}</View>
        ) : null}
      </View>
      {error ? <Text style={styles.inputError}>{error}</Text> : null}
    </View>
  );
}

export function SearchField({
  value,
  onChangeText,
  placeholder = 'Search creators...',
  onSubmit,
  right,
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  onSubmit?: () => void;
  right?: ReactNode;
}) {
  return (
    <View style={styles.searchWrap}>
      <Search size={19} color={colors.muted} strokeWidth={2.1} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.mutedLight}
        style={styles.searchInput}
        returnKeyType="search"
        onSubmitEditing={onSubmit}
      />
      {value.length > 0 ? (
        <Pressable onPress={() => onChangeText('')} hitSlop={8}>
          <X size={17} color={colors.muted} />
        </Pressable>
      ) : null}
      {right}
    </View>
  );
}

/* --------------------------------- Avatar -------------------------------- */
export function Avatar({
  source,
  size = 52,
  online,
  border = true,
  ring = false,
}: {
  source: ImageSource | string;
  size?: number;
  online?: boolean;
  border?: boolean;
  ring?: boolean;
}) {
  const sourceProp = typeof source === 'string' ? { uri: source } : source;
  return (
    <View
      style={[
        styles.avatarWrap,
        { width: size, height: size, borderRadius: size / 2 },
        ring && styles.avatarRing,
      ]}
    >
      <Image
        source={sourceProp}
        style={{ width: size - (ring ? 6 : 0), height: size - (ring ? 6 : 0), borderRadius: size / 2 }}
        contentFit="cover"
        transition={220}
      />
      {border ? <View style={[styles.avatarBorder, { borderRadius: size / 2 }]} /> : null}
      {online !== undefined ? (
        <View
          style={[
            styles.onlineDot,
            { borderColor: colors.white },
            !online && { backgroundColor: colors.mutedLight },
          ]}
        />
      ) : null}
    </View>
  );
}

/* ---------------------------------- Chips -------------------------------- */
export function Chip({
  label,
  selected = false,
  onPress,
  icon,
  size = 'md',
  style,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: ReactNode;
  size?: 'sm' | 'md';
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        size === 'sm' && styles.chipSmall,
        selected && styles.chipSelected,
        pressed && styles.pressed,
        style,
      ]}
    >
      {icon ? <View style={{ marginRight: 5 }}>{icon}</View> : null}
      <Text
        style={[
          styles.chipText,
          size === 'sm' && { fontSize: 11.5 },
          selected && styles.chipTextSelected,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function IconButton({
  children,
  onPress,
  size = 40,
  background = colors.white,
  style,
  accessibilityLabel,
  variant = 'light',
}: {
  children: ReactNode;
  onPress?: () => void;
  size?: number;
  background?: string;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  variant?: 'light' | 'dark' | 'blue';
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      hitSlop={6}
      style={({ pressed }) => [
        styles.iconButton,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor:
            variant === 'dark' ? 'rgba(15,23,42,0.6)' : variant === 'blue' ? colors.primary : background,
        },
        pressed && styles.pressed,
        style,
      ]}
    >
      {children}
    </Pressable>
  );
}

/* -------------------------------- Section -------------------------------- */
export function SectionHeader({
  title,
  subtitle,
  action,
  onPress,
}: {
  title: string;
  subtitle?: string;
  action?: string;
  onPress?: () => void;
}) {
  return (
    <View style={styles.sectionHeader}>
      <View style={{ flex: 1 }}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
      </View>
      {action && onPress ? (
        <Pressable onPress={onPress} style={styles.sectionAction} hitSlop={8}>
          <Text style={styles.sectionActionText}>{action}</Text>
          <ChevronRight size={14} color={colors.primary} strokeWidth={2.3} />
        </Pressable>
      ) : null}
    </View>
  );
}

/* -------------------------------- Rating --------------------------------- */
export function Rating({
  value,
  reviews,
  size = 13,
  showReviews = true,
}: {
  value: number;
  reviews?: number;
  size?: number;
  showReviews?: boolean;
}) {
  return (
    <View style={styles.ratingRow}>
      <Star size={size} color="#F59E0B" fill="#F59E0B" strokeWidth={1.5} />
      <Text style={[styles.ratingValue, { fontSize: size }]}>{value.toFixed(1)}</Text>
      {showReviews && reviews ? (
        <Text style={[styles.ratingReviews, { fontSize: size - 1 }]}>({reviews.toLocaleString('en-IN')})</Text>
      ) : null}
    </View>
  );
}

/* ------------------------------- StatusBadge ----------------------------- */
export function StatusBadge({
  status,
  requestStatus,
  compact = false,
}: {
  status: 'upcoming' | 'completed' | 'cancelled';
  requestStatus?: 'pending' | 'accepted' | 'declined';
  compact?: boolean;
}) {
  const map = {
    pending: { label: 'Pending approval', bg: colors.warningSoft, color: '#B45309', dot: colors.warning },
    upcoming: { label: 'Confirmed', bg: colors.primarySoft, color: colors.primary, dot: colors.primary },
    completed: { label: 'Completed', bg: colors.successSoft, color: colors.success, dot: colors.success },
    declined: { label: 'Declined', bg: colors.dangerSoft, color: colors.danger, dot: colors.danger },
    cancelled: { label: 'Cancelled', bg: colors.dangerSoft, color: colors.danger, dot: colors.danger },
  } as const;
  const key =
    status === 'upcoming' && requestStatus === 'pending'
      ? 'pending'
      : status === 'cancelled' && requestStatus === 'declined'
        ? 'declined'
        : status;
  const current = map[key];
  return (
    <View
      style={[
        styles.statusBadge,
        { backgroundColor: current.bg },
        compact && { paddingHorizontal: 8, paddingVertical: 3 },
      ]}
    >
      <View style={[styles.statusDot, { backgroundColor: current.dot }]} />
      <Text style={[styles.statusText, { color: current.color }, compact && { fontSize: 10 }]}>
        {current.label}
      </Text>
    </View>
  );
}

/* ------------------------------- EmptyState ------------------------------ */
export function EmptyState({
  icon,
  title,
  message,
  actionLabel,
  onAction,
  compact = false,
}: {
  icon?: ReactNode;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
}) {
  return (
    <View style={[styles.emptyState, compact && { paddingVertical: 28 }]}>
      <View style={styles.emptyIcon}>{icon ?? <Search size={28} color={colors.primary} />}</View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyMessage}>{message}</Text>
      {actionLabel && onAction ? (
        <Button
          label={actionLabel}
          onPress={onAction}
          variant="secondary"
          size="md"
          fullWidth={false}
          style={{ marginTop: 18, minWidth: 160 }}
        />
      ) : null}
    </View>
  );
}

/* -------------------------------- Divider -------------------------------- */
export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.divider, style]} />;
}

/* ----------------------------- BottomSheet ------------------------------- */
export function BottomSheet({
  visible,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxHeight = '88%',
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  maxHeight?: `${number}%` | number;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.modalWrap}>
        <Pressable style={styles.modalBackdrop} onPress={onClose} />
        <View style={[styles.sheet, { maxHeight, paddingBottom: Math.max(insets.bottom, 14) }]}>
          <View style={styles.sheetHandle} />
          {title ? (
            <View style={styles.sheetHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sheetTitle}>{title}</Text>
                {subtitle ? <Text style={styles.sheetSubtitle}>{subtitle}</Text> : null}
              </View>
              <Pressable onPress={onClose} style={styles.sheetClose} hitSlop={8}>
                <X size={19} color={colors.ink} />
              </Pressable>
            </View>
          ) : null}
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: footer ? 14 : 4 }}
          >
            {children}
          </ScrollView>
          {footer ? <View style={styles.sheetFooter}>{footer}</View> : null}
        </View>
      </View>
    </Modal>
  );
}

/* ------------------------------- Category -------------------------------- */
const categoryIcons: Record<string, LucideIcon> = {
  food: UtensilsCrossed,
  fashion: Shirt,
  fitness: Dumbbell,
  beauty: Sparkles,
  electronics: Laptop,
  travel: Plane,
  business: BriefcaseBusiness,
};
const categoryTints: Record<string, { bg: string; color: string }> = {
  food: { bg: '#FFF7ED', color: '#EA580C' },
  fashion: { bg: '#FDF2F8', color: '#DB2777' },
  fitness: { bg: '#F0FDF4', color: '#16A34A' },
  beauty: { bg: '#F5F3FF', color: '#7C3AED' },
  electronics: { bg: '#EFF6FF', color: '#2563EB' },
  travel: { bg: '#ECFEFF', color: '#0891B2' },
  business: { bg: '#F8FAFC', color: '#475569' },
};

export function CategoryGlyph({
  category,
  size = 46,
  iconSize = 21,
  label = false,
  selected = false,
  onPress,
}: {
  category: Category;
  size?: number;
  iconSize?: number;
  label?: boolean;
  selected?: boolean;
  onPress?: () => void;
}) {
  const Icon = categoryIcons[category.id] ?? Sparkles;
  const tint = categoryTints[category.id] ?? { bg: colors.primarySoft, color: colors.primary };
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.categoryItem, pressed && styles.pressed]}
    >
      <View
        style={[
          styles.categoryIcon,
          {
            width: size,
            height: size,
            borderRadius: size * 0.32,
            backgroundColor: selected ? colors.primary : tint.bg,
          },
        ]}
      >
        <Icon size={iconSize} color={selected ? colors.white : tint.color} strokeWidth={1.9} />
      </View>
      {label ? (
        <Text style={[styles.categoryLabel, selected && { color: colors.primary }]} numberOfLines={2}>
          {category.shortName}
        </Text>
      ) : null}
    </Pressable>
  );
}

/* -------------------------------- Checkbox -------------------------------- */
export function Checkbox({
  checked,
  onPress,
  label,
}: {
  checked: boolean;
  onPress: () => void;
  label?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      style={styles.checkboxWrap}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
    >
      <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
        {checked ? <Check size={12} color={colors.white} strokeWidth={3} /> : null}
      </View>
      {label ? <Text style={styles.checkboxLabel}>{label}</Text> : null}
    </Pressable>
  );
}

/* -------------------------------- Switch --------------------------------- */
export function ToggleRow({
  title,
  description,
  value,
  onValueChange,
}: {
  title: string;
  description?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}) {
  return (
    <View style={styles.toggleRow}>
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Text style={styles.toggleTitle}>{title}</Text>
        {description ? <Text style={styles.toggleDescription}>{description}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: colors.line, true: colors.primary }}
        thumbColor={colors.white}
        ios_backgroundColor={colors.line}
      />
    </View>
  );
}

/* ------------------------------- MenuRow --------------------------------- */
export function MenuRow({
  icon,
  title,
  subtitle,
  value,
  onPress,
  destructive = false,
  right,
}: {
  icon: ReactNode;
  title: string;
  subtitle?: string;
  value?: string;
  onPress?: () => void;
  destructive?: boolean;
  right?: ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.menuRow, pressed && styles.menuRowPressed]}
    >
      <View style={[styles.menuIcon, destructive && { backgroundColor: colors.dangerSoft }]}>{icon}</View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.menuTitle, destructive && { color: colors.danger }]}>{title}</Text>
        {subtitle ? <Text style={styles.menuSubtitle}>{subtitle}</Text> : null}
      </View>
      {value ? <Text style={styles.menuValue}>{value}</Text> : null}
      {right ?? <ChevronRight size={18} color={colors.mutedLight} strokeWidth={2} />}
    </Pressable>
  );
}

/* ------------------------------- InfoBanner ------------------------------ */
export function InfoBanner({
  icon,
  title,
  message,
  tone = 'blue',
}: {
  icon: ReactNode;
  title?: string;
  message: string;
  tone?: 'blue' | 'green' | 'amber' | 'red';
}) {
  const map = {
    blue: { bg: colors.primarySoft, color: colors.primary },
    green: { bg: colors.successSoft, color: colors.success },
    amber: { bg: colors.warningSoft, color: '#B45309' },
    red: { bg: colors.dangerSoft, color: colors.danger },
  };
  return (
    <View style={[styles.infoBanner, { backgroundColor: map[tone].bg }]}>
      <View style={styles.infoBannerIcon}>{icon}</View>
      <View style={{ flex: 1 }}>
        {title ? <Text style={[styles.infoBannerTitle, { color: map[tone].color }]}>{title}</Text> : null}
        <Text style={[styles.infoBannerMessage, { color: map[tone].color }]}>{message}</Text>
      </View>
    </View>
  );
}

/* --------------------------------- FadeIn -------------------------------- */
export function FadeIn({
  children,
  delay = 0,
  style,
}: {
  children: ReactNode;
  delay?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const [opacity] = useState(() => new Animated.Value(0));
  const [translateY] = useState(() => new Animated.Value(10));
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 420, delay, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 420, delay, useNativeDriver: true }),
    ]).start();
  }, [delay, opacity, translateY]);
  return (
    <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
}

/* -------------------------------- InputRow ------------------------------- */

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.7 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  logoMark: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    overflow: 'hidden',
  },
  logoStar: { position: 'absolute', top: 2, right: 2 },
  logoWord: {
    fontFamily: font.extraBold,
    letterSpacing: -0.8,
    color: colors.ink,
  },

  screen: { flex: 1 },
  screenBody: { width: '100%', maxWidth: layout.maxContentWidth, alignSelf: 'center' },
  scrollContent: { flexGrow: 1 },
  footer: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: 12,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
    ...shadowSoft,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 58,
    paddingHorizontal: layout.screenPadding,
    backgroundColor: colors.white,
  },
  headerTransparent: { backgroundColor: 'transparent' },
  headerSide: { width: 80, alignItems: 'flex-start' },
  headerRight: { alignItems: 'flex-end' },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerCenterLeft: { alignItems: 'flex-start' },
  headerTitle: { fontFamily: font.bold, fontSize: 17, color: colors.ink, letterSpacing: -0.3 },
  headerTitleLeft: { textAlign: 'left' },
  headerSubtitle: {
    fontFamily: font.medium,
    fontSize: 11.5,
    color: colors.muted,
    marginTop: 1,
    textAlign: 'center',
  },

  button: {
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPrimaryShadow: {
    shadowColor: colors.primaryDark,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.24,
    shadowRadius: 12,
    elevation: 4,
  },
  buttonPressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { fontFamily: font.bold, letterSpacing: -0.1 },
  fullWidth: { width: '100%' },

  inputLabel: {
    fontFamily: font.semibold,
    fontSize: 12.5,
    color: colors.inkSoft,
    marginBottom: 7,
  },
  inputWrap: {
    minHeight: 52,
    borderWidth: 1.2,
    borderColor: colors.line,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  inputWrapMultiline: { minHeight: 104, alignItems: 'flex-start', paddingVertical: 12 },
  inputWrapFocused: { borderColor: colors.primary, backgroundColor: colors.white },
  inputWrapError: { borderColor: colors.danger },
  inputIcon: { marginRight: 10 },
  input: {
    flex: 1,
    fontFamily: font.medium,
    fontSize: 14,
    color: colors.ink,
    paddingVertical: 0,
    minHeight: 50,
  },
  inputMultiline: { minHeight: 78, paddingTop: 0 },
  inputWithIcon: {},
  inputRightIcon: { marginLeft: 8, padding: 2 },
  inputError: {
    fontFamily: font.medium,
    fontSize: 11.5,
    color: colors.danger,
    marginTop: 5,
    marginLeft: 2,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 15,
    gap: 10,
    ...shadowSoft,
  },
  searchInput: {
    flex: 1,
    fontFamily: font.medium,
    fontSize: 13.5,
    color: colors.ink,
    paddingVertical: 0,
  },

  avatarWrap: { backgroundColor: colors.primarySoft },
  avatarBorder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  avatarRing: {
    padding: 3,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  onlineDot: {
    position: 'absolute',
    right: 1,
    bottom: 1,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.success,
    borderWidth: 2,
  },

  chip: {
    paddingHorizontal: 13,
    height: 34,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipSmall: { height: 29, paddingHorizontal: 11 },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontFamily: font.semibold, fontSize: 12, color: colors.inkSoft },
  chipTextSelected: { color: colors.white },

  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(226,232,240,0.7)',
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    gap: 12,
  },
  sectionTitle: { fontFamily: font.bold, fontSize: 18, color: colors.ink, letterSpacing: -0.4 },
  sectionSubtitle: { fontFamily: font.regular, fontSize: 12, color: colors.muted, marginTop: 3 },
  sectionAction: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  sectionActionText: { fontFamily: font.semibold, fontSize: 12, color: colors.primary },

  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  ratingValue: { fontFamily: font.bold, color: colors.ink },
  ratingReviews: { fontFamily: font.regular, color: colors.muted },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  statusDot: { width: 5, height: 5, borderRadius: 3 },
  statusText: { fontFamily: font.bold, fontSize: 10.5 },

  emptyState: { alignItems: 'center', paddingVertical: 46, paddingHorizontal: 20 },
  emptyIcon: {
    width: 68,
    height: 68,
    borderRadius: 24,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: { ...typography.h3, textAlign: 'center', marginBottom: 7 },
  emptyMessage: {
    ...typography.body,
    fontSize: 13,
    textAlign: 'center',
    maxWidth: 290,
    lineHeight: 20,
  },

  divider: { height: 1, backgroundColor: colors.lineSoft },

  modalWrap: { flex: 1, justifyContent: 'flex-end' },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15,23,42,0.4)',
  },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  sheetHandle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.line,
    alignSelf: 'center',
    marginBottom: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 17,
    gap: 12,
  },
  sheetTitle: { ...typography.h3, fontSize: 18 },
  sheetSubtitle: { ...typography.caption, marginTop: 3 },
  sheetClose: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetFooter: { paddingTop: 12 },

  categoryItem: { alignItems: 'center', width: 67 },
  categoryIcon: { alignItems: 'center', justifyContent: 'center' },
  categoryLabel: {
    fontFamily: font.semibold,
    fontSize: 10.5,
    color: colors.inkSoft,
    textAlign: 'center',
    marginTop: 7,
    lineHeight: 14,
  },

  checkboxWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  checkbox: {
    width: 21,
    height: 21,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: { backgroundColor: colors.primary, borderColor: colors.primary },
  checkboxLabel: { fontFamily: font.medium, fontSize: 11.5, color: colors.body, flex: 1 },

  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
  },
  toggleTitle: { fontFamily: font.semibold, fontSize: 13.5, color: colors.ink },
  toggleDescription: { fontFamily: font.regular, fontSize: 11.5, color: colors.muted, marginTop: 3, lineHeight: 16 },

  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    paddingVertical: 13,
  },
  menuRowPressed: { opacity: 0.65 },
  menuIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTitle: { fontFamily: font.semibold, fontSize: 13.5, color: colors.ink },
  menuSubtitle: { fontFamily: font.regular, fontSize: 11.5, color: colors.muted, marginTop: 2 },
  menuValue: { fontFamily: font.medium, fontSize: 12, color: colors.muted, marginRight: 2 },

  infoBanner: { borderRadius: radius.md, padding: 13, flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  infoBannerIcon: { paddingTop: 1 },
  infoBannerTitle: { fontFamily: font.bold, fontSize: 12, marginBottom: 2 },
  infoBannerMessage: { fontFamily: font.medium, fontSize: 11.5, lineHeight: 17 },
});

export const uiColors = colors;
