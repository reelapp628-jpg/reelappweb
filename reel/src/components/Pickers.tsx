/**
 * City and option picker bottom sheets.
 */
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, MapPin } from 'lucide-react-native';
import { BottomSheet } from './ui';
import { useApp } from '@/context/AppContext';
import { colors, font, radius } from '@/constants/theme';
import { City } from '@/constants/types';

interface Option {
  label: string;
  value: string;
  description?: string;
}

export function OptionSheet({
  visible,
  onClose,
  title,
  subtitle,
  options,
  value,
  onSelect,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  options: Option[];
  value: string;
  onSelect: (value: string) => void;
}) {
  return (
    <BottomSheet visible={visible} onClose={onClose} title={title} subtitle={subtitle}>
      <View style={{ gap: 2 }}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              onPress={() => {
                onSelect(option.value);
                onClose();
              }}
              style={({ pressed }) => [styles.row, selected && styles.rowSelected, pressed && { opacity: 0.7 }]}
            >
              <View style={[styles.radio, selected && styles.radioSelected]}>
                {selected ? <Check size={13} color={colors.white} strokeWidth={3} /> : null}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowLabel, selected && { color: colors.primary }]}>{option.label}</Text>
                {option.description ? <Text style={styles.rowDescription}>{option.description}</Text> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </BottomSheet>
  );
}

export function CitySheet({
  visible,
  onClose,
  value,
  onSelect,
}: {
  visible: boolean;
  onClose: () => void;
  value: City;
  onSelect: (city: City) => void;
}) {
  const { cities } = useApp();
  return (
    <OptionSheet
      visible={visible}
      onClose={onClose}
      title="Select your city"
      subtitle="We’ll show creators who can visit your business."
      options={cities.map(({ name, count }) => ({
        label: name,
        value: name,
        description: `${count} creator${count === 1 ? '' : 's'} available`,
      }))}
      value={value}
      onSelect={(city) => onSelect(city as City)}
    />
  );
}

export function SelectField({
  label,
  value,
  placeholder,
  onPress,
  icon,
  error,
}: {
  label?: string;
  value: string;
  placeholder: string;
  onPress: () => void;
  icon?: React.ReactNode;
  error?: string;
}) {
  return (
    <View>
      {label ? <Text style={styles.fieldLabel}>{label}</Text> : null}
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.select, error ? styles.selectError : null, pressed && { opacity: 0.7 }]}
      >
        {icon ?? <MapPin size={17} color={colors.muted} />}
        <Text style={[styles.selectValue, !value && styles.selectPlaceholder]} numberOfLines={1}>
          {value || placeholder}
        </Text>
        <View style={styles.chevron}>
          <Text style={styles.chevronText}>⌄</Text>
        </View>
      </Pressable>
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    paddingHorizontal: 12,
    borderRadius: radius.md,
  },
  rowSelected: { backgroundColor: colors.primarySoft },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  rowLabel: { fontFamily: font.semibold, fontSize: 13.5, color: colors.ink },
  rowDescription: { fontFamily: font.regular, fontSize: 11, color: colors.muted, marginTop: 2 },
  fieldLabel: { fontFamily: font.semibold, fontSize: 12.5, color: colors.inkSoft, marginBottom: 7 },
  select: {
    minHeight: 52,
    borderRadius: radius.md,
    borderWidth: 1.2,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  selectValue: { flex: 1, fontFamily: font.medium, fontSize: 13.5, color: colors.ink },
  selectPlaceholder: { color: colors.mutedLight },
  selectError: { borderColor: colors.danger },
  fieldError: { fontFamily: font.medium, fontSize: 10.5, color: colors.danger, marginTop: 5 },
  chevron: {
    width: 24,
    height: 24,
    borderRadius: 9,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevronText: {
    fontFamily: font.bold,
    fontSize: 14,
    color: colors.muted,
    includeFontPadding: false,
    marginTop: -4,
  },
});
