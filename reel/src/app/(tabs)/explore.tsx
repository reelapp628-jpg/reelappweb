/**
 * Explore tab: browse creators by category, city, budget and sort order.
 */
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowDownUp,
  ChevronDown,
  MapPin,
  SearchX,
  SlidersHorizontal,
  X,
} from 'lucide-react-native';
import { Chip, EmptyState, Screen, SearchField } from '@/components/ui';
import { InfluencerCard } from '@/components/InfluencerCard';
import { FilterSheet, SortSheet } from '@/components/Filters';
import { useApp } from '@/context/AppContext';
import { colors, font, radius } from '@/constants/theme';
import { FilterState } from '@/constants/types';
import { filterAndSortInfluencers } from '@/utils/format';

const SORT_LABELS: Record<FilterState['sort'], string> = {
  popular: 'Popular',
  priceLow: 'Price ↑',
  priceHigh: 'Price ↓',
  followers: 'Followers',
  rating: 'Rating',
};

export default function ExploreScreen() {
  const router = useRouter();
  const { selectedCity, setSelectedCity, categories: CATEGORIES, influencers: INFLUENCERS } = useApp();
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<FilterState>({
    city: selectedCity || 'All',
    category: 'all',
    gender: 'All',
    price: 'all',
    rating: 0,
    sort: 'popular',
  });
  const [filterVisible, setFilterVisible] = useState(false);
  const [filterSession, setFilterSession] = useState(0);
  const [sortVisible, setSortVisible] = useState(false);

  const cityFilter = selectedCity || 'All';
  const activeFilters = useMemo<FilterState>(
    () => ({ ...filters, city: cityFilter }),
    [filters, cityFilter],
  );

  const results = useMemo(
    () => filterAndSortInfluencers(INFLUENCERS, search, activeFilters),
    [activeFilters, search, INFLUENCERS],
  );

  const activeFilterCount =
    (filters.gender !== 'All' ? 1 : 0) +
    (filters.price !== 'all' ? 1 : 0) +
    (filters.rating > 0 ? 1 : 0) +
    (filters.category !== 'all' ? 1 : 0);

  const resetAll = () => {
    setSearch('');
    setFilters({
      city: selectedCity || 'All',
      category: 'all',
      gender: 'All',
      price: 'all',
      rating: 0,
      sort: 'popular',
    });
  };

  return (
    <>
      <Screen contentStyle={{ paddingBottom: 26 }}>
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>DISCOVER</Text>
            <Text style={styles.title}>Explore</Text>
          </View>
          <Pressable onPress={() => router.push({ pathname: '/location' })} style={styles.locationPill}>
            <MapPin size={13} color={colors.primary} strokeWidth={2.2} />
            <Text style={styles.locationText}>{cityFilter === 'All' ? 'All cities' : cityFilter}</Text>
            <ChevronDown size={13} color={colors.primary} />
          </Pressable>
        </View>
        <Text style={styles.subtitle}>Find the right creator for your brand, budget and neighbourhood.</Text>

        <View style={styles.searchRow}>
          <View style={{ flex: 1 }}>
            <SearchField
              value={search}
              onChangeText={setSearch}
              placeholder="Search by creator name or city..."
            />
          </View>
          <Pressable
            onPress={() => {
              setFilterSession((current) => current + 1);
              setFilterVisible(true);
            }}
            style={({ pressed }) => [styles.filterButton, pressed && { opacity: 0.75 }]}
          >
            <SlidersHorizontal size={18} color={colors.white} strokeWidth={2.1} />
            {activeFilterCount > 0 ? (
              <View style={styles.filterCount}>
                <Text style={styles.filterCountText}>{activeFilterCount}</Text>
              </View>
            ) : null}
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryRow}
        >
          <Chip
            label="All"
            selected={filters.category === 'all'}
            onPress={() => setFilters((current) => ({ ...current, category: 'all' }))}
          />
          {CATEGORIES.map((category) => (
            <Chip
              key={category.id}
              label={category.shortName}
              selected={filters.category === category.id}
              onPress={() => setFilters((current) => ({ ...current, category: category.id }))}
            />
          ))}
        </ScrollView>

        <View style={styles.controlRow}>
          <View style={styles.resultInfo}>
            <View style={styles.resultDot} />
            <Text style={styles.resultText}>
              <Text style={{ fontFamily: font.bold, color: colors.ink }}>{results.length}</Text> creators found
            </Text>
          </View>
          <Pressable onPress={() => setSortVisible(true)} style={styles.sortButton}>
            <ArrowDownUp size={13} color={colors.inkSoft} />
            <Text style={styles.sortText}>{SORT_LABELS[filters.sort]}</Text>
            <ChevronDown size={12} color={colors.muted} />
          </Pressable>
        </View>

        {activeFilterCount > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.activeFilters}>
            {filters.category !== 'all' ? (
              <Pressable
                style={styles.activeChip}
                onPress={() => setFilters((current) => ({ ...current, category: 'all' }))}
              >
                <Text style={styles.activeChipText}>
                  {CATEGORIES.find((item) => item.id === filters.category)?.shortName}
                </Text>
                <X size={11} color={colors.primary} />
              </Pressable>
            ) : null}
            {filters.gender !== 'All' ? (
              <Pressable
                style={styles.activeChip}
                onPress={() => setFilters((current) => ({ ...current, gender: 'All' }))}
              >
                <Text style={styles.activeChipText}>{filters.gender}</Text>
                <X size={11} color={colors.primary} />
              </Pressable>
            ) : null}
            {filters.price !== 'all' ? (
              <Pressable
                style={styles.activeChip}
                onPress={() => setFilters((current) => ({ ...current, price: 'all' }))}
              >
                <Text style={styles.activeChipText}>
                  {filters.price === 'under1500' ? 'Under ₹1.5k' : filters.price === '1500to2500' ? '₹1.5k–₹2.5k' : '₹2.5k+'}
                </Text>
                <X size={11} color={colors.primary} />
              </Pressable>
            ) : null}
            {filters.rating > 0 ? (
              <Pressable
                style={styles.activeChip}
                onPress={() => setFilters((current) => ({ ...current, rating: 0 }))}
              >
                <Text style={styles.activeChipText}>{filters.rating}+ rating</Text>
                <X size={11} color={colors.primary} />
              </Pressable>
            ) : null}
            <Pressable onPress={resetAll} style={styles.clearAll}>
              <Text style={styles.clearAllText}>Clear all</Text>
            </Pressable>
          </ScrollView>
        ) : null}

        <View style={styles.results}>
          {results.length > 0 ? (
            results.map((creator) => <InfluencerCard key={creator.id} influencer={creator} />)
          ) : (
            <EmptyState
              icon={<SearchX size={28} color={colors.primary} />}
              title="No creators match your search"
              message="Try a different category, widen your budget or explore all cities."
              actionLabel="Reset filters"
              onAction={resetAll}
            />
          )}
        </View>

        <View style={styles.bottomHint}>
          <Text style={styles.bottomHintText}>Showing verified creators across all available cities</Text>
        </View>
      </Screen>

      <FilterSheet
        key={`filter-${filterSession}`}
        visible={filterVisible}
        onClose={() => setFilterVisible(false)}
        filters={activeFilters}
        onApply={(next) => {
          setFilters(next);
          setSelectedCity(next.city === 'All' ? '' : next.city);
        }}
        resultCount={results.length}
      />
      <SortSheet
        visible={sortVisible}
        onClose={() => setSortVisible(false)}
        value={filters.sort}
        onSelect={(sort) => setFilters((current) => ({ ...current, sort }))}
      />
    </>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', paddingTop: 14 },
  eyebrow: { fontFamily: font.bold, fontSize: 8.5, color: colors.primary, letterSpacing: 1.5, marginBottom: 3 },
  title: { fontFamily: font.extraBold, fontSize: 29, color: colors.ink, letterSpacing: -1 },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    height: 34,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
  },
  locationText: { fontFamily: font.bold, fontSize: 10.5, color: colors.primary },
  subtitle: { fontFamily: font.regular, fontSize: 12.5, color: colors.muted, lineHeight: 19, marginTop: 9, marginBottom: 17 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  filterButton: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterCount: {
    position: 'absolute',
    top: -5,
    right: -5,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.ink,
    borderWidth: 2,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterCountText: { fontFamily: font.bold, fontSize: 8.5, color: colors.white },
  categoryRow: { gap: 7, paddingTop: 16, paddingBottom: 4, paddingRight: 10 },
  controlRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 17, marginBottom: 10 },
  resultInfo: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  resultDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.success },
  resultText: { fontFamily: font.medium, fontSize: 11, color: colors.muted },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  sortText: { fontFamily: font.semibold, fontSize: 10, color: colors.inkSoft },
  activeFilters: { gap: 6, paddingBottom: 10 },
  activeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  activeChipText: { fontFamily: font.semibold, fontSize: 9.5, color: colors.primary },
  clearAll: { paddingHorizontal: 5, paddingVertical: 5 },
  clearAllText: { fontFamily: font.semibold, fontSize: 9.5, color: colors.danger },
  results: { marginTop: 2 },
  bottomHint: { alignItems: 'center', paddingTop: 12, paddingBottom: 6 },
  bottomHintText: { fontFamily: font.regular, fontSize: 9, color: colors.mutedLight, textAlign: 'center' },
});
