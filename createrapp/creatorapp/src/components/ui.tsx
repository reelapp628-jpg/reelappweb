/**
 * Core UI kit: text, page/screen shells, buttons, inputs, sheets, states and more.
 */
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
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
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, ChevronRight, Search, X } from 'lucide-react-native';
import { colors, font, layout, radius, shadow, shadowSoft, typography } from '@/constants/theme';
import { initials } from '@/utils/format';

/* ------------------------------------------------------------------ text */

type TextVariant = keyof typeof typography;

export function AppText({
  children,
  variant = 'body',
  color,
  style,
  numberOfLines,
  ...rest
}: {
  children?: React.ReactNode;
  variant?: TextVariant;
  color?: string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
} & React.ComponentProps<typeof Text>) {
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[typography[variant], color ? { color } : null, style]}
      {...rest}
    >
      {children}
    </Text>
  );
}

/* ---------------------------------------------------------------- page */

/**
 * Page shell with a fixed header slot and a scrollable body. Unlike Screen it
 * respects the top safe-area inset, so it can host AppHeader directly.
 */
export function Page({
  header,
  children,
  scroll = true,
  padded = true,
  refreshing,
  onRefresh,
  contentStyle,
  footer,
}: {
  header?: React.ReactNode;
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  contentStyle?: StyleProp<ViewStyle>;
  footer?: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const body = (
    <View
      style={[
        {
          paddingHorizontal: padded ? layout.screenPadding : 0,
          paddingBottom: 32 + insets.bottom,
        },
        contentStyle,
      ]}
    >
      {children}
    </View>
  );

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>{header}</View>
      {scroll ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={Boolean(refreshing)}
                onRefresh={onRefresh}
                tintColor={colors.primary}
              />
            ) : undefined
          }
          contentContainerStyle={{ flexGrow: 1 }}
        >
          {body}
        </ScrollView>
      ) : (
        <View style={{ flex: 1 }}>{body}</View>
      )}
      {footer}
    </View>
  );
}

/* ---------------------------------------------------------------- screen */

export function Screen({
  children,
  scroll = true,
  padded = true,
  refreshing,
  onRefresh,
  contentStyle,
  footer,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  contentStyle?: StyleProp<ViewStyle>;
  footer?: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const content = (
    <View
      style={[
        { paddingHorizontal: padded ? layout.screenPadding : 0 },
        { paddingBottom: 36 + insets.bottom },
        contentStyle,
      ]}
    >
      {children}
    </View>
  );

  return (
    <View style={styles.screen}>
      {scroll ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            onRefresh ? (
              <RefreshControl refreshing={Boolean(refreshing)} onRefresh={onRefresh} tintColor={colors.primary} />
            ) : undefined
          }
          contentContainerStyle={{ flexGrow: 1 }}
        >
          {content}
        </ScrollView>
      ) : (
        <View style={{ flex: 1 }}>{content}</View>
      )}
      {footer}
    </View>
  );
}

export function AppHeader({
  title,
  subtitle,
  onBack,
  right,
  transparent,
}: {
  title?: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
  transparent?: boolean;
}) {
  return (
    <View
      style={[
        styles.header,
        transparent ? { backgroundColor: 'transparent' } : null,
      ]}
    >
      <View style={styles.headerSide}>
        {onBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={10}
            onPress={onBack}
            style={({ pressed }) => [styles.backButton, pressed && { opacity: 0.6 }]}
          >
            <ArrowLeft size={20} color={colors.ink} strokeWidth={2.4} />
          </Pressable>
        ) : null}
      </View>
      <View style={styles.headerCenter}>
        {title ? (
          <AppText variant="h3" numberOfLines={1} style={{ textAlign: 'center' }}>
            {title}
          </AppText>
        ) : null}
        {subtitle ? (
          <AppText variant="tiny" numberOfLines={1} style={{ textAlign: 'center' }}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      <View style={[styles.headerSide, { alignItems: 'flex-end' }]}>{right}</View>
    </View>
  );
}

/* --------------------------------------------------------------- buttons */

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'dark';

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading,
  disabled,
  icon,
  fullWidth = true,
  size = 'md',
  style,
  accessibilityLabel,
}: {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  fullWidth?: boolean;
  size?: 'sm' | 'md' | 'lg';
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const isDisabled = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        buttonSizes[size],
        buttonVariants[variant],
        fullWidth && { alignSelf: 'stretch' },
        pressed && !isDisabled && { opacity: 0.85, transform: [{ scale: 0.995 }] },
        isDisabled && { opacity: 0.55 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' || variant === 'danger' || variant === 'dark' ? colors.white : colors.ink} />
      ) : (
        <>
          {icon}
          <AppText
            variant="label"
            style={[
              { fontFamily: font.bold, fontSize: size === 'lg' ? 15 : 14 },
              buttonTextColor[variant],
              icon ? { marginLeft: 8 } : null,
            ]}
          >
            {label}
          </AppText>
        </>
      )}
    </Pressable>
  );
}

const buttonSizes: Record<string, ViewStyle> = {
  sm: { paddingVertical: 9, paddingHorizontal: 14, borderRadius: radius.sm },
  md: { paddingVertical: 14, paddingHorizontal: 18, borderRadius: radius.md },
  lg: { paddingVertical: 17, paddingHorizontal: 20, borderRadius: radius.md },
};

const buttonVariants: Record<ButtonVariant, ViewStyle> = {
  primary: { backgroundColor: colors.primary },
  secondary: { backgroundColor: colors.primarySoft },
  ghost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.line },
  danger: { backgroundColor: colors.danger },
  dark: { backgroundColor: colors.ink },
};

const buttonTextColor: Record<ButtonVariant, TextStyle> = {
  primary: { color: colors.white },
  secondary: { color: colors.primaryDark },
  ghost: { color: colors.ink },
  danger: { color: colors.white },
  dark: { color: colors.white },
};

export function IconButton({
  icon,
  onPress,
  label,
  background = colors.surface,
  border = true,
  size = 42,
  style,
}: {
  icon: React.ReactNode;
  onPress?: () => void;
  label: string;
  background?: string;
  border?: boolean;
  size?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: background,
          borderWidth: border ? 1 : 0,
          borderColor: colors.line,
        },
        pressed && { opacity: 0.7 },
        style,
      ]}
    >
      {icon}
    </Pressable>
  );
}

/* ----------------------------------------------------------------- input */

export function Input({
  label,
  error,
  icon,
  right,
  style,
  containerStyle,
  ...props
}: TextInputProps & {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
  right?: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[{ marginBottom: 14 }, containerStyle]}>
      {label ? (
        <AppText variant="label" style={{ marginBottom: 7 }}>
          {label}
        </AppText>
      ) : null}
      <View style={[styles.inputWrap, error ? styles.inputError : null]}>
        {icon ? <View style={{ marginRight: 9 }}>{icon}</View> : null}
        <TextInput
          placeholderTextColor={colors.mutedLight}
          style={[styles.input, props.multiline ? styles.inputMultiline : null, style]}
          {...props}
        />
        {right ? <View style={{ marginLeft: 8 }}>{right}</View> : null}
      </View>
      {error ? (
        <AppText variant="tiny" color={colors.danger} style={{ marginTop: 5 }}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

export function SearchInput({
  value,
  onChangeText,
  placeholder = 'Search',
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
}) {
  return (
    <View style={styles.searchWrap}>
      <Search size={17} color={colors.muted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.mutedLight}
        style={styles.searchInput}
        returnKeyType="search"
      />
      {value ? (
        <Pressable onPress={() => onChangeText('')} hitSlop={8} accessibilityLabel="Clear search">
          <X size={16} color={colors.muted} />
        </Pressable>
      ) : null}
    </View>
  );
}

/* ---------------------------------------------------------------- layout */

export function Card({
  children,
  style,
  padded = true,
  onPress,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
  onPress?: () => void;
}) {
  const body = (
    <View style={[styles.card, padded && { padding: 16 }, style]}>{children}</View>
  );
  if (!onPress) return body;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [pressed && { opacity: 0.92, transform: [{ scale: 0.998 }] }]}
    >
      {body}
    </Pressable>
  );
}

export function SectionHeader({
  title,
  actionLabel,
  onAction,
  style,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.sectionHeader, style]}>
      <AppText variant="h3">{title}</AppText>
      {actionLabel ? (
        <Pressable onPress={onAction} hitSlop={8} accessibilityRole="button">
          <AppText variant="label" color={colors.primaryDark}>
            {actionLabel}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height: 1, backgroundColor: colors.line }, style]} />;
}

/* ----------------------------------------------------------------- badge */

export function Badge({
  label,
  tone = 'neutral',
  icon,
  style,
}: {
  label: string;
  tone?: 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'dark';
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const tones = {
    neutral: { bg: colors.surfaceWarm, text: colors.muted },
    primary: { bg: colors.primarySoft, text: colors.primaryDark },
    success: { bg: colors.successSoft, text: colors.success },
    warning: { bg: colors.warningSoft, text: colors.warning },
    danger: { bg: colors.dangerSoft, text: colors.danger },
    dark: { bg: colors.dark, text: colors.white },
  }[tone];

  return (
    <View style={[styles.badge, { backgroundColor: tones.bg }, style]}>
      {icon}
      <AppText variant="tiny" color={tones.text} style={{ fontFamily: font.semibold, fontSize: 10.5 }}>
        {label}
      </AppText>
    </View>
  );
}

/* ---------------------------------------------------------------- avatar */

export function Avatar({
  uri,
  name,
  size = 44,
  ring,
  online,
}: {
  uri?: string | null;
  name?: string;
  size?: number;
  ring?: boolean;
  online?: boolean;
}) {
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const showImage = Boolean(uri) && failedUri !== uri;

  return (
    <View style={{ width: size, height: size }}>
      {showImage ? (
        <Image
          source={{ uri: uri as string }}
          onError={() => setFailedUri(uri || '')}
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: colors.primarySoft,
            borderWidth: ring ? 2.5 : 0,
            borderColor: ring ? colors.white : 'transparent',
          }}
          contentFit="cover"
          transition={180}
          cachePolicy="memory-disk"
        />
      ) : (
        <View
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: colors.primarySoft,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <AppText
            style={{ fontFamily: font.bold, fontSize: size * 0.34, color: colors.primaryDark }}
          >
            {initials(name)}
          </AppText>
        </View>
      )}
      {online ? (
        <View
          style={{
            position: 'absolute',
            right: 0,
            bottom: 0,
            width: Math.max(10, size * 0.26),
            height: Math.max(10, size * 0.26),
            borderRadius: 99,
            backgroundColor: colors.success,
            borderWidth: 2,
            borderColor: colors.background,
          }}
        />
      ) : null}
    </View>
  );
}

/* ----------------------------------------------------------- segmented */

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  style,
}: {
  options: { value: T; label: string; badge?: number }[];
  value: T;
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.segmented, style]}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(option.value)}
            style={[styles.segment, active && styles.segmentActive]}
          >
            <AppText
              variant="label"
              color={active ? colors.ink : colors.muted}
              style={{ fontFamily: active ? font.bold : font.medium, fontSize: 12.5 }}
            >
              {option.label}
            </AppText>
            {option.badge ? (
              <View style={[styles.segmentBadge, active && { backgroundColor: colors.primary }]}>
                <AppText style={{ fontFamily: font.bold, fontSize: 9.5, color: colors.white }}>
                  {option.badge > 9 ? '9+' : option.badge}
                </AppText>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

/* ------------------------------------------------------------- feedback */

export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return (
    <View style={styles.centered}>
      <ActivityIndicator color={colors.primary} />
      <AppText variant="caption" style={{ marginTop: 10 }}>
        {label}
      </AppText>
    </View>
  );
}

export function EmptyState({
  icon,
  title,
  message,
  action,
  actionLabel,
}: {
  icon?: React.ReactNode;
  title: string;
  message: string;
  action?: () => void;
  actionLabel?: string;
}) {
  return (
    <View style={styles.emptyState}>
      <View style={styles.emptyIcon}>{icon}</View>
      <AppText variant="h3" style={{ textAlign: 'center', marginTop: 14 }}>
        {title}
      </AppText>
      <AppText variant="body" color={colors.muted} style={{ textAlign: 'center', marginTop: 6, maxWidth: 300 }}>
        {message}
      </AppText>
      {action && actionLabel ? (
        <Button label={actionLabel} onPress={action} variant="secondary" fullWidth={false} style={{ marginTop: 18 }} />
      ) : null}
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.emptyState}>
      <View style={[styles.emptyIcon, { backgroundColor: colors.dangerSoft }]}>
        <AppText style={{ fontSize: 22 }}>!</AppText>
      </View>
      <AppText variant="h3" style={{ textAlign: 'center', marginTop: 14 }}>
        Could not load this
      </AppText>
      <AppText variant="body" color={colors.muted} style={{ textAlign: 'center', marginTop: 6, maxWidth: 300 }}>
        {message}
      </AppText>
      {onRetry ? (
        <Button label="Try again" onPress={onRetry} variant="secondary" fullWidth={false} style={{ marginTop: 18 }} />
      ) : null}
    </View>
  );
}

/* --------------------------------------------------------------- extras */

export function Toggle({
  value,
  onChange,
  activeColor = colors.success,
  label,
}: {
  value: boolean;
  onChange: (value: boolean) => void;
  activeColor?: string;
  label?: string;
}) {
  return (
    <Switch
      value={value}
      onValueChange={onChange}
      trackColor={{ false: colors.line, true: activeColor }}
      thumbColor={colors.white}
      ios_backgroundColor={colors.line}
      accessibilityLabel={label}
    />
  );
}

export function MenuRow({
  icon,
  title,
  subtitle,
  onPress,
  right,
  danger,
  last,
}: {
  icon?: React.ReactNode;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  right?: React.ReactNode;
  danger?: boolean;
  last?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.menuRow,
        !last && { borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
        pressed && { opacity: 0.65 },
      ]}
    >
      {icon ? <View style={styles.menuIcon}>{icon}</View> : null}
      <View style={{ flex: 1 }}>
        <AppText variant="label" color={danger ? colors.danger : colors.ink}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="tiny" style={{ marginTop: 2 }}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {right || <ChevronRight size={18} color={colors.mutedLight} />}
    </Pressable>
  );
}

export function Sheet({
  visible,
  onClose,
  title,
  children,
  footer,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.sheetOverlay}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Close" />
        <View style={[styles.sheet, { paddingBottom: Math.max(18, insets.bottom) }]}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHeader}>
            <AppText variant="h3">{title}</AppText>
            <IconButton icon={<X size={18} color={colors.ink} />} label="Close" onPress={onClose} size={34} />
          </View>
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: 8 }}
          >
            {children}
          </ScrollView>
          {footer ? <View style={{ marginTop: 14 }}>{footer}</View> : null}
        </View>
      </View>
    </Modal>
  );
}

export function StatBlock({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <View style={{ flex: 1 }}>
      <AppText variant="tiny">{label}</AppText>
      <AppText variant="h3" style={{ marginTop: 3 }}>
        {value}
      </AppText>
      {hint ? (
        <AppText variant="tiny" color={colors.success} style={{ marginTop: 1 }}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

export function Row({
  children,
  style,
  gap = 10,
  align = 'center',
  justify = 'flex-start',
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  gap?: number;
  align?: ViewStyle['alignItems'];
  justify?: ViewStyle['justifyContent'];
}) {
  return <View style={[{ flexDirection: 'row', alignItems: align, justifyContent: justify, gap }, style]}>{children}</View>;
}

export function IconTile({
  icon,
  background = colors.primarySoft,
  size = 44,
}: {
  icon: React.ReactNode;
  background?: string;
  size?: number;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.34,
        backgroundColor: background,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {icon}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: layout.screenPadding,
    paddingTop: Platform.OS === 'ios' ? 4 : 10,
    paddingBottom: 10,
    backgroundColor: colors.background,
    gap: 8,
  },
  headerSide: { width: 46, justifyContent: 'center' },
  headerCenter: { flex: 1, alignItems: 'center' },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 0,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    minHeight: 52,
    ...shadowSoft,
  },
  inputError: { borderColor: colors.danger },
  input: {
    flex: 1,
    fontFamily: font.regular,
    fontSize: 14,
    color: colors.ink,
    paddingVertical: Platform.OS === 'ios' ? 14 : 11,
  },
  inputMultiline: { minHeight: 96, textAlignVertical: 'top' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: 13,
    height: 46,
  },
  searchInput: {
    flex: 1,
    fontFamily: font.regular,
    fontSize: 13.5,
    color: colors.ink,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    ...shadowSoft,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 24,
    marginBottom: 12,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: radius.full,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 46, paddingHorizontal: 20 },
  emptyIcon: {
    width: 62,
    height: 62,
    borderRadius: 22,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    padding: 4,
    gap: 4,
  },
  segment: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: radius.sm,
  },
  segmentActive: {
    backgroundColor: colors.surface,
    ...shadowSoft,
  },
  segmentBadge: {
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.mutedLight,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  menuIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: colors.surfaceWarm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 20,
    paddingTop: 10,
    maxHeight: '88%',
    ...shadow,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.line,
    marginBottom: 14,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
});
