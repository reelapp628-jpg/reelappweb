/**
 * Search results screen: paginated creators for a chosen city or search query.
 * Results come from the API (20 per page) so cities with 100+ creators stay fast.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronDown, MapPin, SearchX, Users } from 'lucide-react-native';
import { AppHeader, Button, Chip, EmptyState, SearchField } from '@/components/ui';
import { InfluencerCard } from '@/components/InfluencerCard';
import { useApp } from '@/context/AppContext';
import { api } from '@/services/api';
import { adaptInfluencer } from '@/services/adapters';
import { colors, font, layout, radius } from '@/constants/theme';
import { Influencer } from '@/constants/types';

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 350;

const SORT_OPTIONS = [
  { key: 'rating', label: 'Top rated' },
  { key: 'popular', label: 'Popular' },
  { key: 'followers', label: 'Followers' },
  { key: 'priceLow', label: 'Price ↑' },
  { key: 'priceHigh', label: 'Price ↓' },
] as const;

type SortKey = (typeof SORT_OPTIONS)[number]['key'];

export default function SearchScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { showToast } = useApp();
  const params = useLocalSearchParams<{ city?: string; q?: string }>();
  const city = (typeof params.city === 'string' ? params.city : '').trim();
  const initialQuery = (typeof params.q === 'string' ? params.q : '').trim();

  const [searchText, setSearchText] = useState(initialQuery);
  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState<SortKey>('rating');
  const [creators, setCreators] = useState<Influencer[]>([]);
  const [meta, setMeta] = useState<{ page: number; pages: number; total: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const requestId = useRef(0);
  const loadMoreRequest = useRef(0);
  const loadingMoreRef = useRef(false);

  // Keep the text input in sync if the route is opened with a different query.
  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      setSearchText(initialQuery);
      setQuery(initialQuery);
    });
    return () => {
      cancelled = true;
    };
  }, [initialQuery]);

  // Debounce typing so every keystroke does not hit the API.
  useEffect(() => {
    const timer = setTimeout(() => setQuery(searchText.trim()), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchText]);

  const buildUrl = useCallback(
    (page: number) => {
      const parts = [
        `page=${page}`,
        `limit=${PAGE_SIZE}`,
        `sort=${encodeURIComponent(sort)}`,
        city ? `city=${encodeURIComponent(city)}` : '',
        query ? `search=${encodeURIComponent(query)}` : '',
      ];
      return `/influencers?${parts.filter(Boolean).join('&')}`;
    },
    [city, query, sort],
  );

  const loadFirstPage = useCallback(
    async (mode: 'initial' | 'refresh' = 'initial') => {
      const id = ++requestId.current;
      loadMoreRequest.current += 1;
      loadingMoreRef.current = false;
      if (mode === 'refresh') {
        setRefreshing(true);
      } else {
        setLoading(true);
        setCreators([]);
        setMeta(null);
      }
      setLoadingMore(false);
      setError('');
      try {
        const response = await api.public<Influencer[]>(buildUrl(1));
        if (id !== requestId.current) return;
        setCreators((response.data || []).map(adaptInfluencer));
        const nextMeta = response.meta;
        setMeta(nextMeta ? { page: nextMeta.page, pages: nextMeta.pages, total: nextMeta.total } : null);
      } catch (err) {
        if (id !== requestId.current) return;
        const message = err instanceof Error ? err.message : 'Unable to load creators';
        if (mode === 'refresh') {
          showToast(message);
        } else {
          setError(message);
          setCreators([]);
          setMeta(null);
        }
      } finally {
        if (id === requestId.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [buildUrl, showToast],
  );

  useEffect(() => {
    void Promise.resolve().then(() => loadFirstPage('initial'));
  }, [loadFirstPage]);

  const loadMore = useCallback(async () => {
    if (
      loading ||
      refreshing ||
      loadingMore ||
      loadingMoreRef.current ||
      !meta ||
      meta.page >= meta.pages
    ) {
      return;
    }
    loadingMoreRef.current = true;
    const moreId = ++loadMoreRequest.current;
    const id = requestId.current;
    setLoadingMore(true);
    try {
      const response = await api.public<Influencer[]>(buildUrl(meta.page + 1));
      if (id !== requestId.current) return;
      const next = (response.data || []).map(adaptInfluencer);
      setCreators((current) => {
        const seen = new Set(current.map((item) => item.id));
        return [...current, ...next.filter((item) => !seen.has(item.id))];
      });
      if (response.meta) {
        setMeta({ page: response.meta.page, pages: response.meta.pages, total: response.meta.total });
      }
    } catch (err) {
      if (id === requestId.current) {
        showToast(err instanceof Error ? err.message : 'Unable to load more creators');
      }
    } finally {
      if (moreId === loadMoreRequest.current) {
        loadingMoreRef.current = false;
        if (id === requestId.current) setLoadingMore(false);
      }
    }
  }, [buildUrl, loading, loadingMore, meta, refreshing, showToast]);

  const changeCity = () => {
    router.replace({ pathname: '/location', params: city ? { city } : {} });
  };

  const showAllCities = () => {
    router.replace({ pathname: '/search', params: query ? { q: query } : {} });
  };

  const clearSearch = () => {
    setSearchText('');
    setQuery('');
  };

  const hasMore = Boolean(meta && meta.page < meta.pages && meta.total > 0);
  const total = meta?.total ?? creators.length;

  const listHeader = (
    <View style={styles.headerBlock}>
      <View style={styles.toolbar}>
        <Pressable
          onPress={changeCity}
          style={styles.cityPill}
          accessibilityRole="button"
          accessibilityLabel="Change city"
        >
          <MapPin size={14} color={colors.primary} strokeWidth={2.2} />
          <Text style={styles.cityPillText} numberOfLines={1}>
            {city || 'All cities'}
          </Text>
          <ChevronDown size={14} color={colors.primary} />
        </Pressable>
        {city ? (
          <Pressable onPress={showAllCities} style={styles.allCitiesButton} accessibilityRole="button">
            <Text style={styles.allCitiesText}>All cities</Text>
          </Pressable>
        ) : null}
      </View>

      <SearchField
        value={searchText}
        onChangeText={setSearchText}
        placeholder={city ? `Search creators in ${city}...` : 'Search creator, handle or city...'}
        onSubmit={() => setQuery(searchText.trim())}
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sortRow}>
        {SORT_OPTIONS.map((option) => (
          <Chip
            key={option.key}
            label={option.label}
            size="sm"
            selected={sort === option.key}
            onPress={() => setSort(option.key)}
          />
        ))}
      </ScrollView>

      {!(loading && creators.length === 0) ? (
        <View style={styles.metaRow}>
          <View style={styles.metaDot} />
          <Text style={styles.metaText}>
            <Text style={styles.metaStrong}>{total.toLocaleString('en-IN')}</Text> creator{total === 1 ? '' : 's'} found
            {city ? ` in ${city}` : ' across all cities'}
            {query ? ` for “${query}”` : ''}
          </Text>
        </View>
      ) : null}
    </View>
  );

  const listEmpty = loading ? (
    <View style={styles.centerBox}>
      <ActivityIndicator color={colors.primary} />
      <Text style={styles.loadingText}>Finding creators…</Text>
    </View>
  ) : error ? (
    <EmptyState
      icon={<SearchX size={27} color={colors.primary} />}
      title="Couldn’t load creators"
      message={error}
      actionLabel="Try again"
      onAction={() => void loadFirstPage('initial')}
    />
  ) : (
    <EmptyState
      icon={<Users size={27} color={colors.primary} />}
      title={query ? `No creators match “${query}”` : city ? `No creators in ${city} yet` : 'No creators available yet'}
      message={
        query
          ? 'Try a different name or handle, or clear the search to see everyone.'
          : 'Try another city or explore all cities — new creators join every week.'
      }
      actionLabel={query ? 'Clear search' : city ? 'Show all cities' : undefined}
      onAction={query ? clearSearch : city ? showAllCities : undefined}
    />
  );

  const listFooter =
    loading || creators.length === 0 ? undefined : (
      <View style={styles.footer}>
        {loadingMore ? (
          <View style={styles.footerRow}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={styles.footerText}>Loading more creators…</Text>
          </View>
        ) : hasMore ? (
          <Button
            label="Load more creators"
            variant="outline"
            size="md"
            onPress={() => void loadMore()}
          />
        ) : (
          <Text style={styles.footerText}>
            You’ve seen all {creators.length.toLocaleString('en-IN')} creator{creators.length === 1 ? '' : 's'}.
          </Text>
        )}
      </View>
    );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <AppHeader
        title={city ? `Creators in ${city}` : 'Search creators'}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
      />
      <View style={styles.body}>
        <FlatList
          data={creators}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <InfluencerCard influencer={item} />}
          ListHeaderComponent={listHeader}
          ListEmptyComponent={listEmpty}
          ListFooterComponent={listFooter}
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 28 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          onEndReached={() => void loadMore()}
          onEndReachedThreshold={0.4}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadFirstPage('refresh')}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  body: { flex: 1, width: '100%', maxWidth: layout.maxContentWidth, alignSelf: 'center' },
  content: { paddingHorizontal: layout.screenPadding, flexGrow: 1 },

  headerBlock: { paddingTop: 12 },
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  cityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    maxWidth: '78%',
    height: 34,
    paddingHorizontal: 11,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
  },
  cityPillText: { fontFamily: font.bold, fontSize: 11, color: colors.primary, flexShrink: 1 },
  allCitiesButton: {
    height: 34,
    paddingHorizontal: 11,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    justifyContent: 'center',
  },
  allCitiesText: { fontFamily: font.semibold, fontSize: 10.5, color: colors.inkSoft },

  sortRow: { gap: 7, paddingTop: 14, paddingBottom: 2, paddingRight: 10 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14, marginBottom: 12 },
  metaDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.success },
  metaText: { fontFamily: font.medium, fontSize: 11, color: colors.muted, flexShrink: 1 },
  metaStrong: { fontFamily: font.bold, color: colors.ink },

  centerBox: { alignItems: 'center', justifyContent: 'center', paddingVertical: 56, gap: 10 },
  loadingText: { fontFamily: font.medium, fontSize: 11.5, color: colors.muted },

  footer: { paddingTop: 10, paddingBottom: 6, alignItems: 'center' },
  footerRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10 },
  footerText: { fontFamily: font.medium, fontSize: 10.5, color: colors.muted, textAlign: 'center' },
});
