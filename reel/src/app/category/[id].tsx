/**
 * Category screen: creators filtered by a single category.
 */
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowRight, MapPin, SearchX } from 'lucide-react-native';
import { AppHeader, CategoryGlyph, Chip, EmptyState, Screen } from '@/components/ui';
import { InfluencerCard } from '@/components/InfluencerCard';
import { useApp } from '@/context/AppContext';
import { colors, font, radius } from '@/constants/theme';

export default function CategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { selectedCity, categories: CATEGORIES, influencers: INFLUENCERS } = useApp();
  const [cityOnly, setCityOnly] = useState(Boolean(selectedCity));

  const category = CATEGORIES.find((item) => item.id === id);
  const allCreators = useMemo(
    () => INFLUENCERS.filter((creator) => creator.categoryIds.includes(category?.id || '')).sort((a, b) => b.popularity - a.popularity),
    [category?.id, INFLUENCERS],
  );
  const creators = cityOnly && selectedCity ? allCreators.filter((creator) => creator.city.toLowerCase() === selectedCity.toLowerCase()) : allCreators;
  const startingPrice = allCreators.length > 0 ? Math.min(...allCreators.map((creator) => creator.price)) : 0;
  const totalReviews = allCreators.reduce((sum, creator) => sum + creator.reviews, 0);

  if (!category) return <Screen><AppHeader title="Category" onBack={() => router.back()} /><EmptyState title="Category unavailable" message="Please try again later." /></Screen>;
  return (
    <Screen contentStyle={{ paddingBottom: 28 }}>
      <AppHeader title="Category" onBack={() => (router.canGoBack() ? router.back() : router.replace('/home'))} />
      <View style={styles.hero}>
        <View style={styles.heroShape} />
        <CategoryGlyph category={category} size={52} iconSize={23} />
        <Text style={styles.title}>{category.name}</Text>
        <Text style={styles.description}>{category.description}</Text>
        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Text style={styles.metaValue}>{allCreators.length}</Text>
            <Text style={styles.metaLabel}>creators</Text>
          </View>
          <View style={styles.metaDivider} />
          <View style={styles.metaItem}>
            <Text style={styles.metaValue}>{startingPrice > 0 ? `₹${startingPrice.toLocaleString('en-IN')}+` : '—'}</Text>
            <Text style={styles.metaLabel}>starting price</Text>
          </View>
          <View style={styles.metaDivider} />
          <View style={styles.metaItem}>
            <Text style={styles.metaValue}>{totalReviews.toLocaleString('en-IN')}</Text>
            <Text style={styles.metaLabel}>reviews</Text>
          </View>
        </View>
      </View>

      {selectedCity ? (
        <View style={styles.controls}>
          <Pressable
            onPress={() => setCityOnly((value) => !value)}
            style={[styles.cityToggle, cityOnly && styles.cityToggleActive]}
          >
            <MapPin size={13} color={cityOnly ? colors.white : colors.primary} />
            <Text style={[styles.cityToggleText, cityOnly && { color: colors.white }]}>
              {cityOnly ? `In ${selectedCity}` : 'All cities'}
            </Text>
          </Pressable>
          <Chip
            label={cityOnly ? 'Show all cities' : `Only ${selectedCity}`}
            size="sm"
            onPress={() => setCityOnly((value) => !value)}
            selected={!cityOnly}
          />
        </View>
      ) : null}

      <View style={styles.resultHead}>
        <Text style={styles.resultTitle}>
          {creators.length} creator{creators.length === 1 ? '' : 's'} available
        </Text>
        <Text style={styles.resultSubtitle}>Sorted by popularity</Text>
      </View>

      {creators.length > 0 ? (
        creators.map((creator) => <InfluencerCard key={creator.id} influencer={creator} />)
      ) : (
        <EmptyState
          icon={<SearchX size={27} color={colors.primary} />}
          title={cityOnly && selectedCity ? `No ${category.shortName.toLowerCase()} creators in ${selectedCity} yet` : 'No creators in this category yet'}
          message="Widen your search to all cities — many creators are happy to travel for a great campaign."
          actionLabel="Show all cities"
          onAction={() => setCityOnly(false)}
        />
      )}

      <Pressable onPress={() => router.push('/explore')} style={styles.exploreAll}>
        <Text style={styles.exploreText}>Looking for something else? Explore all creators</Text>
        <ArrowRight size={14} color={colors.primary} />
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.xl,
    padding: 18,
    marginTop: 8,
    overflow: 'hidden',
  },
  heroShape: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(255,255,255,0.38)',
    right: -60,
    top: -70,
  },
  title: { fontFamily: font.extraBold, fontSize: 24, color: colors.ink, letterSpacing: -0.8, marginTop: 12 },
  description: { fontFamily: font.regular, fontSize: 11.5, lineHeight: 18, color: colors.body, marginTop: 6, maxWidth: 290 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 15, marginTop: 16 },
  metaItem: { gap: 1 },
  metaValue: { fontFamily: font.extraBold, fontSize: 13, color: colors.primary },
  metaLabel: { fontFamily: font.medium, fontSize: 8, color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.3 },
  metaDivider: { width: 1, height: 24, backgroundColor: '#C7DDFB' },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 18, marginBottom: 16 },
  cityToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 34,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.primary,
    paddingHorizontal: 11,
    backgroundColor: colors.white,
  },
  cityToggleActive: { backgroundColor: colors.primary },
  cityToggleText: { fontFamily: font.bold, fontSize: 10.5, color: colors.primary },
  resultHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 11 },
  resultTitle: { fontFamily: font.bold, fontSize: 12, color: colors.ink },
  resultSubtitle: { fontFamily: font.medium, fontSize: 9.5, color: colors.muted },
  exploreAll: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 14,
    marginTop: 7,
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
  },
  exploreText: { fontFamily: font.semibold, fontSize: 10.5, color: colors.primary, textAlign: 'center' },
});
