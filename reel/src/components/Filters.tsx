/**
 * Explore filters: category, city, price range and sorting.
 */
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, RotateCcw, SlidersHorizontal, Star } from 'lucide-react-native';
import { BottomSheet, Button, Chip } from './ui';
import { useApp } from '@/context/AppContext';
import { colors, font, radius } from '@/constants/theme';
import { City, FilterState, Gender } from '@/constants/types';

const PRICE_OPTIONS: { label: string; value: FilterState['price'] }[] = [
  { label: 'Any budget', value: 'all' },
  { label: 'Under ₹1,500', value: 'under1500' },
  { label: '₹1,500 – ₹2,500', value: '1500to2500' },
  { label: 'Above ₹2,500', value: 'above2500' },
];

const RATING_OPTIONS = [
  { label: 'Any rating', value: 0 },
  { label: '4.5+', value: 4.5 },
  { label: '4.8+', value: 4.8 },
];

const SORT_OPTIONS: { label: string; value: FilterState['sort']; description: string }[] = [
  { label: 'Most popular', value: 'popular', description: 'Recommended for your business' },
  { label: 'Price: low to high', value: 'priceLow', description: 'Start with the best value' },
  { label: 'Price: high to low', value: 'priceHigh', description: 'Premium creators first' },
  { label: 'Most followers', value: 'followers', description: 'Largest audiences first' },
  { label: 'Highest rated', value: 'rating', description: 'Top reviewed creators' },
];

export function FilterSheet({
  visible,
  onClose,
  filters,
  onApply,
  resultCount,
}: {
  visible: boolean;
  onClose: () => void;
  filters: FilterState;
  onApply: (filters: FilterState) => void;
  resultCount: number;
}) {
  const { categories: CATEGORIES, cities } = useApp();
  const [draft, setDraft] = useState<FilterState>(filters);

  const update = <K extends keyof FilterState>(key: K, value: FilterState[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  const reset = () => {
    setDraft({
      city: filters.city,
      category: 'all',
      gender: 'All',
      price: 'all',
      rating: 0,
      sort: filters.sort,
    });
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Refine your search"
      subtitle="Find a creator who fits your vibe and budget."
      maxHeight="92%"
      footer={
        <View style={styles.footerRow}>
          <Button label="Reset" variant="outline" onPress={reset} fullWidth={false} style={{ width: 102 }} />
          <Button
            label={`Show ${resultCount} creator${resultCount === 1 ? '' : 's'}`}
            onPress={() => {
              onApply(draft);
              onClose();
            }}
            style={{ flex: 1 }}
          />
        </View>
      }
    >
      <View style={styles.filterHeaderRow}>
        <View style={styles.filterIcon}><SlidersHorizontal size={16} color={colors.primary} /></View>
        <Text style={styles.filterHeaderText}>Filters</Text>
        <Pressable onPress={reset} style={styles.resetMini}>
          <RotateCcw size={12} color={colors.muted} />
          <Text style={styles.resetMiniText}>Reset</Text>
        </Pressable>
      </View>

      <Text style={styles.groupLabel}>Location</Text>
      <View style={styles.chipWrap}>
        <Chip label="All cities" selected={draft.city === 'All'} onPress={() => update('city', 'All')} />
        {cities.map(({ name: city }) => (
          <Chip
            key={city}
            label={city}
            selected={draft.city === city}
            onPress={() => update('city', city as City)}
          />
        ))}
      </View>

      <Text style={styles.groupLabel}>Category</Text>
      <View style={styles.chipWrap}>
        <Chip label="All categories" selected={draft.category === 'all'} onPress={() => update('category', 'all')} />
        {CATEGORIES.map((category) => (
          <Chip
            key={category.id}
            label={category.shortName}
            selected={draft.category === category.id}
            onPress={() => update('category', category.id)}
          />
        ))}
      </View>

      <Text style={styles.groupLabel}>Creator gender</Text>
      <View style={styles.chipWrap}>
        {(['All', 'Female', 'Male'] as const).map((gender) => (
          <Chip
            key={gender}
            label={gender === 'All' ? 'Any' : gender}
            selected={draft.gender === gender}
            onPress={() => update('gender', gender as Gender | 'All')}
          />
        ))}
      </View>

      <Text style={styles.groupLabel}>Promotion budget</Text>
      <View style={styles.chipWrap}>
        {PRICE_OPTIONS.map((option) => (
          <Chip
            key={option.value}
            label={option.label}
            selected={draft.price === option.value}
            onPress={() => update('price', option.value)}
          />
        ))}
      </View>

      <Text style={styles.groupLabel}>Minimum rating</Text>
      <View style={styles.chipWrap}>
        {RATING_OPTIONS.map((option) => (
          <Chip
            key={option.value}
            label={option.label}
            selected={draft.rating === option.value}
            icon={option.value > 0 ? <Star size={11} color={draft.rating === option.value ? colors.white : '#F59E0B'} fill="#F59E0B" /> : undefined}
            onPress={() => update('rating', option.value)}
          />
        ))}
      </View>
    </BottomSheet>
  );
}

export function SortSheet({
  visible,
  onClose,
  value,
  onSelect,
}: {
  visible: boolean;
  onClose: () => void;
  value: FilterState['sort'];
  onSelect: (sort: FilterState['sort']) => void;
}) {
  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Sort creators"
      subtitle="Choose how your results are ordered."
    >
      <View style={{ gap: 2 }}>
        {SORT_OPTIONS.map((option) => {
          const selected = value === option.value;
          return (
            <Pressable
              key={option.value}
              onPress={() => {
                onSelect(option.value);
                onClose();
              }}
              style={({ pressed }) => [styles.sortRow, selected && styles.sortRowSelected, pressed && { opacity: 0.7 }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.sortLabel, selected && { color: colors.primary }]}>{option.label}</Text>
                <Text style={styles.sortDescription}>{option.description}</Text>
              </View>
              <View style={[styles.sortCheck, selected && styles.sortCheckSelected]}>
                {selected ? <Check size={12} color={colors.white} strokeWidth={3} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  footerRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  filterHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 3 },
  filterIcon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterHeaderText: { fontFamily: font.bold, fontSize: 13, color: colors.ink, flex: 1 },
  resetMini: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  resetMiniText: { fontFamily: font.semibold, fontSize: 10.5, color: colors.muted },
  groupLabel: {
    fontFamily: font.bold,
    fontSize: 11.5,
    color: colors.inkSoft,
    marginTop: 18,
    marginBottom: 9,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    paddingHorizontal: 12,
    borderRadius: radius.md,
  },
  sortRowSelected: { backgroundColor: colors.primarySoft },
  sortLabel: { fontFamily: font.semibold, fontSize: 13.5, color: colors.ink },
  sortDescription: { fontFamily: font.regular, fontSize: 10.5, color: colors.muted, marginTop: 2 },
  sortCheck: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sortCheckSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
});
