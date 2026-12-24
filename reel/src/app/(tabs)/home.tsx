/**
 * Home tab: city search entry, categories and top-rated (trending) creators.
 * Home only shows the highest-rated creators; full results live on /search.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowRight,
  Bell,
  ChevronDown,
  ChevronRight,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
  Zap,
} from 'lucide-react-native';
import {
  Button,
  CategoryGlyph,
  EmptyState,
  Logo,
  Screen,
  SectionHeader,
} from '@/components/ui';
import { MarketplaceBannerArt } from '@/components/MarketplaceBannerArt';
import { TrendingCreatorCard } from '@/components/InfluencerCard';
import { useApp } from '@/context/AppContext';
import { api } from '@/services/api';
import { adaptInfluencer } from '@/services/adapters';
import { colors, font, radius, shadow } from '@/constants/theme';
import { Influencer } from '@/constants/types';
import { getGreeting } from '@/utils/format';

const TRENDING_LIMIT = 6;

export default function HomeScreen() {
  const router = useRouter();
  const {
    user,
    selectedCity,
    setSelectedCity,
    notifications,
    startBooking,
    categories: CATEGORIES,
    cities,
    influencers: INFLUENCERS,
    refresh,
    refreshCatalog,
  } = useApp();
  const [refreshing, setRefreshing] = useState(false);
  const [trendingState, setTrendingState] = useState<{
    city: string;
    items: Influencer[];
    total: number | null;
    loading: boolean;
    error: string;
  }>(() => ({ city: selectedCity, items: [], total: null, loading: true, error: '' }));
  const trendingRequest = useRef(0);

  const unread = notifications.filter((item) => !item.read).length;

  // Top-rated creators for the selected city (or all cities) come from the API
  // so the home screen stays light even when a city has 100+ creators.
  const loadTrending = useCallback(async (city: string) => {
    const id = ++trendingRequest.current;
    try {
      const query = [
        'page=1',
        `limit=${TRENDING_LIMIT}`,
        'sort=rating',
        city ? `city=${encodeURIComponent(city)}` : '',
      ]
        .filter(Boolean)
        .join('&');
      const response = await api.public<any[]>(`/influencers?${query}`);
      if (id !== trendingRequest.current) return;
      setTrendingState({
        city,
        items: (response.data || []).map(adaptInfluencer),
        total: response.meta?.total ?? null,
        loading: false,
        error: '',
      });
    } catch (error) {
      if (id !== trendingRequest.current) return;
      const message = error instanceof Error ? error.message : 'Unable to load top-rated creators';
      setTrendingState((current) => {
        const keepItems = current.city === city && current.items.length > 0;
        return {
          city,
          items: keepItems ? current.items : [],
          total: keepItems ? current.total : null,
          loading: false,
          error: message,
        };
      });
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => loadTrending(selectedCity));
  }, [loadTrending, selectedCity]);

  // While a new city is loading, ignore the previous city's cached creators.
  const trending = trendingState.city === selectedCity ? trendingState.items : [];
  const totalCreators = trendingState.city === selectedCity ? trendingState.total : null;
  const trendingLoading =
    trendingState.city !== selectedCity || trendingState.loading;
  const trendingError = trendingState.city === selectedCity ? trendingState.error : '';

  const heroCreator = trending[0];
  const heroHasRating = Boolean(heroCreator && heroCreator.reviews > 0 && heroCreator.rating > 0);
  const totalCount = totalCreators ?? INFLUENCERS.length;

  const openLocation = () => {
    router.push({ pathname: '/location' });
  };

  const openSearchForCity = (city?: string) => {
    if (city) {
      setSelectedCity(city);
      router.push({ pathname: '/search', params: { city } });
      return;
    }
    router.push({ pathname: '/search' });
  };

  const openSearchForSelectedCity = () => openSearchForCity(selectedCity || undefined);

  const retryTrending = () => {
    setTrendingState((current) => ({ ...current, loading: true, error: '' }));
    void loadTrending(selectedCity);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([refresh(), refreshCatalog(), loadTrending(selectedCity)]);
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <Screen
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />
      }
      contentStyle={{ paddingBottom: 30 }}
    >
      <View style={styles.header}>
        <Logo size={21} />
        <View style={styles.headerRight}>
          {selectedCity ? (
            <Pressable
              onPress={() => router.push({ pathname: '/location' })}
              style={styles.locationPill}
            >
              <MapPin size={12.5} color={colors.primary} strokeWidth={2.2} />
              <Text style={styles.locationPillText}>{selectedCity}</Text>
              <ChevronDown size={12} color={colors.primary} />
            </Pressable>
          ) : null}
          <Pressable style={styles.bellButton} onPress={() => router.push('/notifications')}>
            <Bell size={19} color={colors.ink} strokeWidth={2} />
            {unread > 0 ? <View style={styles.bellDot} /> : null}
          </Pressable>
        </View>
      </View>

      <View style={styles.greetingRow}>
        <Text style={styles.greeting}>{getGreeting()}, {user.name.split(' ')[0]}</Text>
        {selectedCity ? (
          <View style={styles.onlineBadge}>
            <View style={styles.onlineDot} />
            <Text style={styles.onlineText}>Live in {selectedCity}</Text>
          </View>
        ) : null}
      </View>

      <LinearGradient
        colors={['#EFF6FF', '#DCEBFF'] as const}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <View style={styles.heroCircle} />
        <View style={styles.heroCircleTwo} />
        <View style={styles.heroContent}>
          <View style={styles.heroEyebrow}>
            <Sparkles size={10} color={colors.primary} />
            <Text style={styles.heroEyebrowText}>GROW WITH LOCAL CREATORS</Text>
          </View>
          <Text style={styles.heroTitle}>
            Apna Business Online Laayein Aur Customers Badhaayein!
          </Text>
          <Text style={styles.heroSubtitle}>Top influencers ke through apne business ki promotion karwayein.</Text>
          <Pressable
            onPress={() => openSearchForCity(selectedCity || undefined)}
            style={({ pressed }) => [styles.heroButton, pressed && { opacity: 0.85 }]}
          >
            <Text style={styles.heroButtonText}>Find Influencers</Text>
            <ArrowRight size={14} color={colors.white} strokeWidth={2.5} />
          </Pressable>
        </View>
        <View style={styles.heroImageWrap}>
        {heroCreator?.image?.uri ? (
          <Image source={heroCreator.image} style={styles.heroImage} contentFit="cover" transition={300} />
        ) : (
          <MarketplaceBannerArt variant="business" />
        )}
          <View style={styles.heroImageFade} />
        </View>
        <View style={styles.heroRating}>
          <Star size={11} color="#F59E0B" fill="#F59E0B" />
          <Text style={styles.heroRatingText}>
            {heroCreator ? (heroHasRating ? heroCreator.rating.toFixed(1) : 'New') : '—'}
          </Text>
          <Text style={styles.heroRatingLabel}>{heroHasRating ? 'creator rating' : 'top creator'}</Text>
        </View>
      </LinearGradient>

      <View style={styles.searchCard}>
        <View style={styles.searchRow}>
          <MapPin size={18} color={colors.primary} strokeWidth={2.1} />
          <Pressable
            onPress={openLocation}
            style={styles.searchInputWrap}
            accessibilityRole="button"
            accessibilityLabel="Choose your city"
          >
            <Text style={styles.searchPlaceholder}>Enter your city</Text>
          </Pressable>
          <Pressable
            onPress={openLocation}
            style={({ pressed }) => [styles.searchButton, pressed && { opacity: 0.8 }]}
            accessibilityLabel="Search location"
          >
            <Search size={18} color={colors.white} strokeWidth={2.3} />
          </Pressable>
        </View>
        {cities.length > 0 ? (
          <View style={styles.suggestedRow}>
            <Text style={styles.suggestedLabel}>Popular:</Text>
            {cities.map(({ name: city }) => (
              <Pressable key={city} onPress={() => openSearchForCity(city)} style={styles.cityChip}>
                <Text style={styles.cityChipText}>{city}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>

      <View style={styles.section}>
        <SectionHeader
          title="Popular Categories"
          action="Explore all"
          onPress={() => router.push('/explore')}
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryScroll}
        >
          {CATEGORIES.map((category) => (
            <CategoryGlyph
              key={category.id}
              category={category}
              label
              onPress={() =>
                router.push({ pathname: '/category/[id]', params: { id: category.id } })
              }
            />
          ))}
        </ScrollView>
      </View>

      <View style={styles.section}>
        <SectionHeader
          title="Trending Influencers"
          subtitle={
            selectedCity
              ? `Top-rated creators in ${selectedCity}`
              : 'Top-rated creators across all cities'
          }
          action="View all"
          onPress={openSearchForSelectedCity}
        />
        {trendingLoading && trending.length === 0 ? (
          <View style={styles.trendingState}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={styles.trendingStateText}>Loading top-rated creators…</Text>
          </View>
        ) : trendingError && trending.length === 0 ? (
          <View style={styles.trendingState}>
            <Text style={styles.trendingStateText}>{trendingError}</Text>
            <Button
              label="Try again"
              variant="secondary"
              size="sm"
              fullWidth={false}
              onPress={retryTrending}
            />
          </View>
        ) : trending.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingRight: 4 }}>
            {trending.map((creator) => (
              <TrendingCreatorCard key={creator.id} influencer={creator} />
            ))}
          </ScrollView>
        ) : (
          <EmptyState
            compact
            icon={<TrendingUp size={24} color={colors.primary} />}
            title={selectedCity ? `No creators in ${selectedCity} yet` : 'No creators available yet'}
            message="Try another city to discover top-rated local creators."
            actionLabel="Explore all cities"
            onAction={() => openSearchForCity()}
          />
        )}
      </View>

      <View style={styles.proofStrip}>
        <View style={styles.proofIcon}><ShieldCheck size={17} color={colors.primary} /></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.proofTitle}>Verified, local and ready to shoot</Text>
          <Text style={styles.proofText}>Every creator is reviewed by CreatorBook</Text>
        </View>
        <View style={styles.proofStat}>
          <Text style={styles.proofStatValue}>{totalCount.toLocaleString('en-IN')}</Text>
          <Text style={styles.proofStatLabel}>creators</Text>
        </View>
      </View>

      <Pressable
          onPress={() => {
            if (!heroCreator) return;
            startBooking(heroCreator.id);
          router.push('/booking/promotion');
        }}
        style={({ pressed }) => [styles.bookingCta, pressed && { opacity: 0.9 }]}
      >
        <View style={styles.ctaIcon}><Zap size={19} color={colors.white} fill={colors.white} /></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.ctaTitle}>Ready to go viral?</Text>
          <Text style={styles.ctaText}>{heroCreator ? `Book ${heroCreator.name.split(' ')[0]} for your next campaign.` : 'Explore creators for your next campaign.'}</Text>
        </View>
        <ChevronRight size={19} color={colors.white} />
      </Pressable>

      <Pressable
        onPress={openSearchForSelectedCity}
        style={({ pressed }) => [styles.trendRow, pressed && { opacity: 0.7 }]}
        accessibilityRole="button"
      >
        <TrendingUp size={14} color={colors.success} />
        <Text style={styles.trendText}>
          {totalCreators !== null
            ? `${totalCreators.toLocaleString('en-IN')} creator${totalCreators === 1 ? '' : 's'} available ${selectedCity ? `in ${selectedCity}` : 'across all cities'}`
            : 'Browse all creators'}
        </Text>
        <ChevronRight size={14} color={colors.muted} />
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 10,
    height: 33,
    borderRadius: radius.full,
  },
  locationPillText: { fontFamily: font.bold, fontSize: 11, color: colors.primary },
  bellButton: {
    width: 37,
    height: 37,
    borderRadius: 19,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellDot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.danger,
    borderWidth: 1.5,
    borderColor: colors.white,
  },
  greetingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 20, marginBottom: 14 },
  greeting: { fontFamily: font.semibold, fontSize: 13, color: colors.inkSoft },
  onlineBadge: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  onlineDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.success },
  onlineText: { fontFamily: font.medium, fontSize: 9.5, color: colors.muted },

  hero: {
    height: 242,
    borderRadius: 24,
    overflow: 'hidden',
    padding: 19,
  },
  heroCircle: {
    position: 'absolute',
    width: 230,
    height: 230,
    borderRadius: 115,
    borderWidth: 1,
    borderColor: 'rgba(37,99,235,0.12)',
    top: -85,
    right: 7,
  },
  heroCircleTwo: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(255,255,255,0.3)',
    bottom: -95,
    left: 22,
  },
  heroContent: { width: '64%', zIndex: 2 },
  heroEyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.72)',
  },
  heroEyebrowText: { fontFamily: font.bold, fontSize: 6.5, color: colors.primary, letterSpacing: 0.5 },
  heroTitle: {
    fontFamily: font.extraBold,
    fontSize: 19,
    lineHeight: 25,
    color: colors.primaryDeep,
    letterSpacing: -0.7,
    marginTop: 10,
  },
  heroSubtitle: {
    fontFamily: font.medium,
    fontSize: 9.5,
    lineHeight: 14,
    color: '#334A75',
    marginTop: 7,
    maxWidth: 195,
  },
  heroButton: {
    height: 36,
    alignSelf: 'flex-start',
    paddingHorizontal: 13,
    borderRadius: 10,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 13,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  heroButtonText: { fontFamily: font.bold, fontSize: 10.5, color: colors.white },
  heroImageWrap: {
    position: 'absolute',
    right: 8,
    bottom: 0,
    width: 135,
    height: 205,
    borderTopLeftRadius: 62,
    borderTopRightRadius: 26,
    overflow: 'hidden',
    zIndex: 1,
  },
  heroImage: { width: '100%', height: '100%' },
  heroImageFade: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 30,
    backgroundColor: 'rgba(220,235,255,0.18)',
  },
  heroRating: {
    position: 'absolute',
    right: 12,
    top: 92,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderRadius: radius.full,
    paddingHorizontal: 7,
    paddingVertical: 5,
    zIndex: 3,
  },
  heroRatingText: { fontFamily: font.bold, fontSize: 9, color: colors.ink },
  heroRatingLabel: { fontFamily: font.medium, fontSize: 7, color: colors.muted },

  searchCard: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    padding: 9,
    marginTop: 13,
    ...shadow,
  },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: colors.surface, borderRadius: radius.md, paddingLeft: 12, paddingRight: 5, minHeight: 47 },
  searchInputWrap: { flex: 1, minHeight: 47, justifyContent: 'center' },
  searchPlaceholder: { fontFamily: font.medium, fontSize: 12.5, color: colors.muted },
  searchButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  suggestedRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', paddingHorizontal: 5, paddingTop: 8, gap: 6 },
  suggestedLabel: { fontFamily: font.medium, fontSize: 9.5, color: colors.muted },
  cityChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.full, backgroundColor: colors.primarySoft },
  cityChipText: { fontFamily: font.semibold, fontSize: 9, color: colors.primary },

  section: { marginTop: 25 },
  trendingState: {
    minHeight: 120,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    backgroundColor: colors.surface,
    paddingHorizontal: 18,
    paddingVertical: 20,
  },
  trendingStateText: {
    fontFamily: font.medium,
    fontSize: 11,
    lineHeight: 16,
    color: colors.muted,
    textAlign: 'center',
  },
  categoryScroll: { gap: 4, paddingRight: 12, paddingVertical: 2 },
  proofStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 25,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.lg,
    padding: 12,
  },
  proofIcon: { width: 37, height: 37, borderRadius: 12, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  proofTitle: { fontFamily: font.bold, fontSize: 11.5, color: colors.ink },
  proofText: { fontFamily: font.medium, fontSize: 9.5, color: colors.muted, marginTop: 2 },
  proofStat: { alignItems: 'center', paddingLeft: 9, borderLeftWidth: 1, borderLeftColor: '#C7DDFB' },
  proofStatValue: { fontFamily: font.extraBold, fontSize: 15, color: colors.primary },
  proofStatLabel: { fontFamily: font.medium, fontSize: 7.5, color: colors.muted },

  bookingCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: colors.primaryDeep,
    borderRadius: radius.lg,
    padding: 14,
    marginTop: 27,
    overflow: 'hidden',
  },
  ctaIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.13)', alignItems: 'center', justifyContent: 'center' },
  ctaTitle: { fontFamily: font.bold, fontSize: 12.5, color: colors.white },
  ctaText: { fontFamily: font.regular, fontSize: 9.5, color: 'rgba(255,255,255,0.67)', marginTop: 2 },
  trendRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 17 },
  trendText: { fontFamily: font.medium, fontSize: 9.5, color: colors.muted },
});
