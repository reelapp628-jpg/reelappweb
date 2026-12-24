/**
 * Creator card shown in lists (photo, stats, price and favourite button).
 */
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { BadgeCheck, Heart, MapPin, Play, Star } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { colors, font, radius, shadowSoft } from '@/constants/theme';
import { Influencer } from '@/constants/types';
import { formatCurrency } from '@/utils/format';
import { Avatar, Button, Rating } from './ui';

function VerifiedName({ name, verified, size = 15 }: { name: string; verified: boolean; size?: number }) {
  return (
    <View style={styles.nameRow}>
      <Text style={[styles.name, { fontSize: size }]} numberOfLines={1}>
        {name}
      </Text>
      {verified ? <BadgeCheck size={size + 1} color={colors.primary} fill={colors.primarySoft} strokeWidth={2} /> : null}
    </View>
  );
}

export function CreatorStats({ influencer, compact = false }: { influencer: Influencer; compact?: boolean }) {
  const hasRating = influencer.reviews > 0 && influencer.rating > 0;
  return (
    <View style={[styles.statsRow, compact && { gap: 10 }]}>
      <View style={styles.stat}>
        <Text style={[styles.statValue, compact && { fontSize: 11 }]}>{influencer.followers}</Text>
        <Text style={[styles.statLabel, compact && { fontSize: 9 }]}>Followers</Text>
      </View>
      <View style={styles.statDivider} />
      <View style={styles.stat}>
        <Text style={[styles.statValue, compact && { fontSize: 11 }]}>{influencer.avgViews}</Text>
        <Text style={[styles.statLabel, compact && { fontSize: 9 }]}>Avg views</Text>
      </View>
      {hasRating ? (
        <>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
              <Star size={11} color="#F59E0B" fill="#F59E0B" />
              <Text style={[styles.statValue, compact && { fontSize: 11 }]}>{influencer.rating}</Text>
            </View>
            <Text style={[styles.statLabel, compact && { fontSize: 9 }]}>Rating</Text>
          </View>
        </>
      ) : null}
    </View>
  );
}

export function InfluencerCard({
  influencer,
  showBook = true,
  showFavorite = true,
}: {
  influencer: Influencer;
  showBook?: boolean;
  showFavorite?: boolean;
}) {
  const router = useRouter();
  const { favorites, toggleFavorite, startBooking, showToast, cacheInfluencer } = useApp();
  const isFavorite = favorites.includes(influencer.id);

  const openProfile = () => {
    cacheInfluencer(influencer);
    router.push({ pathname: '/influencer/[id]', params: { id: influencer.id } });
  };

  const handleFavorite = () => {
    void toggleFavorite(influencer.id).then(() => showToast(isFavorite ? 'Removed from favourites' : 'Saved to favourites'))
      .catch((error) => showToast(error instanceof Error ? error.message : 'Unable to update favourites'));
  };

  const handleBook = () => {
    startBooking(influencer.id);
    router.push('/booking/promotion');
  };

  return (
    <Pressable
      onPress={openProfile}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.93 }]}
    >
      <View style={styles.cardImageWrap}>
        <Image source={influencer.image} style={styles.cardImage} contentFit="cover" transition={250} />
        <View style={styles.cardImageBadge}>
          <Play size={9} color={colors.white} fill={colors.white} />
          <Text style={styles.cardImageBadgeText}>Creator</Text>
        </View>
        {showFavorite ? (
          <Pressable
            onPress={handleFavorite}
            hitSlop={8}
            style={styles.favoriteButton}
            accessibilityLabel={isFavorite ? 'Remove from favourites' : 'Add to favourites'}
          >
            <Heart
              size={16}
              color={isFavorite ? colors.danger : colors.ink}
              fill={isFavorite ? colors.danger : 'transparent'}
              strokeWidth={2}
            />
          </Pressable>
        ) : null}
      </View>
      <View style={styles.cardBody}>
        <VerifiedName name={influencer.name} verified={influencer.verified} />
        <View style={styles.locationRow}>
          <MapPin size={11} color={colors.muted} strokeWidth={2.1} />
          <Text style={styles.locationText} numberOfLines={1}>
            {influencer.city}
          </Text>
        </View>
        <CreatorStats influencer={influencer} compact />
        <View style={styles.cardBottom}>
          <View>
            <Text style={styles.priceStarting}>Starting from</Text>
            <Text style={styles.price}>{formatCurrency(influencer.price)}</Text>
          </View>
          {showBook ? (
            <Button
              label="Book Now"
              onPress={handleBook}
              size="sm"
              fullWidth={false}
              style={styles.bookButton}
              textStyle={{ fontSize: 11.5 }}
            />
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

export function TrendingCreatorCard({
  influencer,
  width = 270,
}: {
  influencer: Influencer;
  width?: number;
}) {
  const router = useRouter();
  const { favorites, toggleFavorite, startBooking, showToast } = useApp();
  const favorite = favorites.includes(influencer.id);

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/influencer/[id]', params: { id: influencer.id } })}
      style={({ pressed }) => [styles.trendingCard, { width }, pressed && { opacity: 0.95 }]}
    >
      <View style={styles.trendingImageWrap}>
        <Image source={influencer.image} style={styles.trendingImage} contentFit="cover" transition={250} />
        <View style={styles.viewsPill}>
          <Play size={9} color={colors.white} fill={colors.white} />
          <Text style={styles.viewsText}>{influencer.avgViews} views</Text>
        </View>
        <Pressable
          onPress={() => {
            void toggleFavorite(influencer.id).then(() => showToast(favorite ? 'Removed from favourites' : 'Saved to favourites'))
              .catch((error) => showToast(error instanceof Error ? error.message : 'Unable to update favourites'));
          }}
          style={styles.trendingHeart}
          hitSlop={8}
        >
          <Heart
            size={17}
            color={favorite ? colors.danger : colors.ink}
            fill={favorite ? colors.danger : colors.white}
            strokeWidth={2}
          />
        </Pressable>
      </View>
      <View style={styles.trendingBody}>
        <View style={styles.trendingTopRow}>
          <View style={{ flex: 1 }}>
            <VerifiedName name={influencer.name} verified={influencer.verified} size={15.5} />
            <View style={styles.locationRow}>
              <MapPin size={11} color={colors.muted} />
              <Text style={styles.locationText} numberOfLines={1}>
                {influencer.city} · {influencer.followers} followers
              </Text>
            </View>
          </View>
          {influencer.reviews > 0 && influencer.rating > 0 ? (
            <Rating value={influencer.rating} size={11.5} showReviews={false} />
          ) : null}
        </View>
        <View style={styles.trendingBottom}>
          <View>
            <Text style={styles.priceStarting}>Shoot + Reel Post</Text>
            <Text style={styles.price}>{formatCurrency(influencer.price)}</Text>
          </View>
          <Button
            label="Book Now"
            size="sm"
            fullWidth={false}
            onPress={() => {
              startBooking(influencer.id);
              router.push('/booking/promotion');
            }}
            style={{ minWidth: 94 }}
            textStyle={{ fontSize: 11.5 }}
          />
        </View>
      </View>
    </Pressable>
  );
}

export function CompactCreator({ influencer, subtitle }: { influencer: Influencer; subtitle?: string }) {
  return (
    <View style={styles.compactCreator}>
      <Avatar source={influencer.image} size={48} />
      <View style={{ flex: 1 }}>
        <VerifiedName name={influencer.name} verified={influencer.verified} size={13.5} />
        <Text style={styles.compactSub} numberOfLines={1}>
          {subtitle ?? `${influencer.city} · ${influencer.followers} followers`}
        </Text>
      </View>
    </View>
  );
}

export function FavoriteButton({ influencerId }: { influencerId: string }) {
  const { favorites, toggleFavorite, showToast } = useApp();
  const favorite = favorites.includes(influencerId);
  return (
    <Pressable
      onPress={() => {
        void toggleFavorite(influencerId).then(() => showToast(favorite ? 'Removed from favourites' : 'Saved to favourites'))
          .catch((error) => showToast(error instanceof Error ? error.message : 'Unable to update favourites'));
      }}
      style={styles.headerFav}
      hitSlop={8}
    >
      <Heart size={18} color={favorite ? colors.danger : colors.ink} fill={favorite ? colors.danger : 'transparent'} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: 10,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    marginBottom: 12,
    ...shadowSoft,
  },
  cardImageWrap: { width: 100, height: 132, borderRadius: radius.md, overflow: 'hidden' },
  cardImage: { width: '100%', height: '100%' },
  cardImageBadge: {
    position: 'absolute',
    bottom: 7,
    left: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(15,23,42,0.68)',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
  },
  cardImageBadgeText: { fontFamily: font.semibold, fontSize: 8, color: colors.white },
  favoriteButton: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 27,
    height: 27,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.94)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: { flex: 1, paddingLeft: 12, paddingVertical: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  name: { fontFamily: font.bold, color: colors.ink, letterSpacing: -0.25, flexShrink: 1 },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 3 },
  locationText: { fontFamily: font.medium, fontSize: 10.5, color: colors.muted, flexShrink: 1 },
  statsRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 9 },
  stat: { alignItems: 'flex-start' },
  statValue: { fontFamily: font.bold, fontSize: 11.5, color: colors.inkSoft },
  statLabel: { fontFamily: font.regular, fontSize: 9, color: colors.muted, marginTop: 1 },
  statDivider: { width: 1, height: 20, backgroundColor: colors.lineSoft },
  cardBottom: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 'auto',
    gap: 8,
  },
  priceStarting: { fontFamily: font.medium, fontSize: 9.5, color: colors.muted },
  price: { fontFamily: font.extraBold, fontSize: 16, color: colors.ink, letterSpacing: -0.4, marginTop: 1 },
  bookButton: { height: 33, paddingHorizontal: 13, borderRadius: 10 },

  trendingCard: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    overflow: 'hidden',
    marginRight: 13,
    ...shadowSoft,
  },
  trendingImageWrap: { height: 158, backgroundColor: colors.primarySoft },
  trendingImage: { width: '100%', height: '100%' },
  viewsPill: {
    position: 'absolute',
    bottom: 9,
    left: 9,
    flexDirection: 'row',
    gap: 4,
    alignItems: 'center',
    backgroundColor: 'rgba(15,23,42,0.68)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  viewsText: { fontFamily: font.semibold, fontSize: 9, color: colors.white },
  trendingHeart: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 31,
    height: 31,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.94)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  trendingBody: { padding: 12 },
  trendingTopRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  trendingBottom: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 11,
  },

  compactCreator: { flexDirection: 'row', alignItems: 'center', gap: 11, flex: 1 },
  compactSub: { fontFamily: font.medium, fontSize: 11, color: colors.muted, marginTop: 3 },

  headerFav: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadowSoft,
  },
});
