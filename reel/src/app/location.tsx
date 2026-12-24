/**
 * Location picker screen: search and choose a city with available creators.
 */
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check, ChevronRight, MapPin, Search, SearchX } from 'lucide-react-native';
import { AppHeader, Button, EmptyState, Screen } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { colors, font, radius, shadowSoft } from '@/constants/theme';
import { City } from '@/constants/types';

export default function LocationScreen() {
  const router = useRouter();
  const { query: initialQuery, city: initialCityParam } = useLocalSearchParams<{
    query?: string;
    city?: string;
  }>();
  const { selectedCity, updateUser, showToast, cities } = useApp();
  const initialText = typeof initialQuery === 'string' ? initialQuery.trim() : '';
  const initialNeedle = initialText.toLowerCase();
  const paramCity = cities.find(
    (item) => item.name.toLowerCase() === String(initialCityParam || '').trim().toLowerCase(),
  );
  const initialExact = cities.find((item) => item.name.toLowerCase() === initialNeedle);
  const initialMatches = initialNeedle
    ? cities.filter((item) => item.name.toLowerCase().includes(initialNeedle))
    : [];
  const initialCity = paramCity ?? initialExact ?? (initialMatches.length === 1 ? initialMatches[0] : undefined);

  const [query, setQuery] = useState(initialCity ? '' : initialText);
  const [chosenCity, setChosenCity] = useState<City>(initialCity?.name ?? selectedCity);
  const [busy, setBusy] = useState(false);

  const normalizedQuery = query.trim().toLowerCase();

  const cityMatches = useMemo(
    () => cities.filter((item) => item.name.toLowerCase().includes(normalizedQuery)),
    [cities, normalizedQuery],
  );

  const creatorCount = (city: string) =>
    cities.find((item) => item.name.toLowerCase() === city.toLowerCase())?.count ?? 0;

  // Saves the chosen city and opens the dedicated search-results screen for it.
  const openCity = async (city: City) => {
    if (busy) return;
    if (!city) {
      showToast('Choose a city first');
      return;
    }
    setBusy(true);
    setChosenCity(city);
    try {
      await updateUser({ city });
    } catch (error) {
      setBusy(false);
      showToast(error instanceof Error ? error.message : 'Unable to update your location');
      return;
    }
    setBusy(false);
    showToast(`Showing creators in ${city}`);
    router.replace({ pathname: '/search', params: { city } });
  };

  return (
    <Screen
      footer={
        <View style={styles.footerWrap}>
          <View style={styles.footerSelection}>
            <View style={styles.footerPin}><MapPin size={15} color={colors.primary} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.footerLabel}>Selected city</Text>
              <Text style={styles.footerValue}>{chosenCity || 'No city selected'}</Text>
            </View>
          </View>
          <Button
            label={chosenCity ? `Show creators in ${chosenCity}` : 'Select a city'}
            onPress={() => void openCity(chosenCity)}
            loading={busy}
          />
        </View>
      }
    >
      <AppHeader title="Choose city" onBack={() => (router.canGoBack() ? router.back() : router.replace('/home'))} centered />
      <Text style={styles.title}>Where should creators{'\n'}visit your business?</Text>
      <Text style={styles.subtitle}>Search by city. Only cities with available creators are shown.</Text>

      <View style={styles.searchWrap}>
        <Search size={19} color={colors.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search city..."
          placeholderTextColor={colors.mutedLight}
          style={styles.searchInput}
          returnKeyType="search"
          onSubmitEditing={() => {
            if (cityMatches.length === 1) void openCity(cityMatches[0].name);
          }}
          maxLength={60}
        />
        {query ? (
          <Pressable onPress={() => setQuery('')} hitSlop={8}>
            <SearchX size={16} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>

      {normalizedQuery ? (
        <View style={styles.searchResults}>
          <Text style={styles.sectionLabel}>SEARCH RESULTS</Text>
          {cityMatches.map(({ name: city }) => (
            <Pressable
              key={city}
              style={styles.resultRow}
              disabled={busy}
              onPress={() => void openCity(city)}
            >
              <View style={styles.resultIcon}><MapPin size={16} color={colors.primary} /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.resultTitle}>{city}</Text>
                <Text style={styles.resultText}>
                  {creatorCount(city)} creator{creatorCount(city) === 1 ? '' : 's'} available
                </Text>
              </View>
              {chosenCity === city ? (
                <View style={styles.cityCheck}><Check size={10} color={colors.white} strokeWidth={3} /></View>
              ) : (
                <ChevronRight size={16} color={colors.mutedLight} />
              )}
            </Pressable>
          ))}
          {cityMatches.length === 0 ? (
            <EmptyState
              compact
              icon={<SearchX size={26} color={colors.primary} />}
              title="No city found"
              message="No creators are available in this city yet. Try another city."
            />
          ) : null}
        </View>
      ) : (
        <>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionLabel}>CITIES WITH CREATORS</Text>
            <Text style={styles.sectionHint}>Tap to select</Text>
          </View>
          {cities.length > 0 ? (
            <View style={styles.cityGrid}>
              {cities.map(({ name: city, count }) => {
                const selected = chosenCity.toLowerCase() === city.toLowerCase();
                return (
                  <Pressable
                    key={city}
                    onPress={() => setChosenCity(city)}
                    style={({ pressed }) => [
                      styles.cityCard,
                      selected && styles.cityCardSelected,
                      pressed && { opacity: 0.8 },
                    ]}
                  >
                    <View style={[styles.cityIcon, selected && { backgroundColor: colors.primary }]}>
                      <MapPin size={16} color={selected ? colors.white : colors.primary} fill={selected ? colors.white : 'transparent'} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.cityName, selected && { color: colors.primary }]}>{city}</Text>
                      <Text style={styles.cityMeta}>{count} creator{count === 1 ? '' : 's'}</Text>
                    </View>
                    {selected ? (
                      <View style={styles.cityCheck}><Check size={10} color={colors.white} strokeWidth={3} /></View>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <EmptyState
              icon={<MapPin size={26} color={colors.primary} />}
              title="No cities available"
              message="Creators haven’t been added to any city yet. Please check back soon."
            />
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    fontFamily: font.extraBold,
    fontSize: 27,
    lineHeight: 35,
    color: colors.ink,
    letterSpacing: -1,
    marginTop: 14,
  },
  subtitle: { fontFamily: font.regular, fontSize: 12.5, lineHeight: 19, color: colors.body, marginTop: 8, marginBottom: 19 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    height: 51,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    paddingHorizontal: 14,
    ...shadowSoft,
  },
  searchInput: { flex: 1, fontFamily: font.medium, fontSize: 13, color: colors.ink },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 24, marginBottom: 10 },
  sectionLabel: { fontFamily: font.bold, fontSize: 9, color: colors.muted, letterSpacing: 1.1 },
  sectionHint: { fontFamily: font.medium, fontSize: 9, color: colors.mutedLight },
  cityGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  cityCard: {
    width: '48.6%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: 10,
  },
  cityCardSelected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  cityIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  cityName: { fontFamily: font.bold, fontSize: 12, color: colors.ink },
  cityMeta: { fontFamily: font.regular, fontSize: 9, color: colors.muted, marginTop: 2 },
  cityCheck: { width: 16, height: 16, borderRadius: 8, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  searchResults: { marginTop: 21 },
  resultRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  resultIcon: { width: 36, height: 36, borderRadius: 11, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  resultTitle: { fontFamily: font.semibold, fontSize: 12.5, color: colors.ink },
  resultText: { fontFamily: font.regular, fontSize: 10, color: colors.muted, marginTop: 2 },
  footerWrap: { width: '100%', maxWidth: 480, alignSelf: 'center' },
  footerSelection: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 10 },
  footerPin: { width: 30, height: 30, borderRadius: 9, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  footerLabel: { fontFamily: font.regular, fontSize: 9.5, color: colors.muted },
  footerValue: { fontFamily: font.bold, fontSize: 12, color: colors.ink, marginTop: 1 },
});
