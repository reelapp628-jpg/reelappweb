/**
 * Creator profile screen: about, stats, portfolio preview (video poster + play badge) and booking CTA.
 */
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BadgeCheck,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Heart,
  MapPin,
  Play,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Video,
} from 'lucide-react-native';
import {
  AppHeader,
  Avatar,
  BottomSheet,
  Button,
  Chip,
  InfoBanner,
  Rating,
  Screen,
  SectionHeader,
} from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { api } from '@/services/api';
import { adaptInfluencer } from '@/services/adapters';
import { isVideoUrl, videoThumbnailUrl } from '@/utils/media';
import { colors, font, radius, shadowSoft } from '@/constants/theme';
import { Influencer } from '@/constants/types';
import { getPromotion, getPromotionPrice, formatCurrency } from '@/utils/format';

export default function InfluencerProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    favorites,
    toggleFavorite,
    startBooking,
    showToast,
    influencers: INFLUENCERS,
    promotions: PROMOTIONS,
    cacheInfluencer,
  } = useApp();
  const [reviewsVisible, setReviewsVisible] = useState(false);
  const [reviews, setReviews] = useState<{ id: string; name: string; businessName: string; rating: number; date: string; text: string }[]>([]);
  const [remoteInfluencer, setRemoteInfluencer] = useState<Influencer | null>(null);
  const [failedId, setFailedId] = useState<string | null>(null);

  const contextInfluencer = INFLUENCERS.find((item) => item.id === id);
  const influencer =
    contextInfluencer ?? (remoteInfluencer && remoteInfluencer.id === id ? remoteInfluencer : undefined);

  // Creators outside the first catalog page (e.g. from a large city search) are
  // loaded directly by id so their profile still opens.
  React.useEffect(() => {
    if (!id || contextInfluencer) return;
    let active = true;
    api
      .public<any>(`/influencers/${encodeURIComponent(id)}`)
      .then((response) => {
        if (!active) return;
        setFailedId((current) => (current === id ? null : current));
        const creator = adaptInfluencer(response.data);
        setRemoteInfluencer(creator);
        cacheInfluencer(creator);
      })
      .catch(() => {
        if (active) setFailedId(id);
      });
    return () => {
      active = false;
    };
  }, [id, contextInfluencer, cacheInfluencer]);

  React.useEffect(() => {
    if (!id) return;
    let active = true;
    api.public<any[]>(`/influencers/${encodeURIComponent(id)}/reviews?limit=20`)
      .then((response) => { if (active) setReviews((response.data || []).map((item) => ({ ...item, businessName: item.businessName || '', date: item.date || '' }))); })
      .catch((error) => { if (active) showToast(error instanceof Error ? error.message : 'Unable to load reviews'); });
    return () => { active = false; };
  }, [id, showToast]);

  if (!influencer) {
    if (failedId !== id) {
      return (
        <Screen>
          <StatusBar style="dark" />
          <AppHeader
            title="Creator profile"
            onBack={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
          />
          <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 80, gap: 10 }}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={{ fontFamily: font.medium, fontSize: 11.5, color: colors.muted }}>
              Loading creator profile…
            </Text>
          </View>
        </Screen>
      );
    }
    return (
      <Screen>
        <StatusBar style="dark" />
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))} style={{ marginTop: 20 }}><Text>Back</Text></Pressable>
        <Text style={{ fontFamily: font.bold, marginTop: 40 }}>Creator not found</Text>
      </Screen>
    );
  }

  const isFavorite = favorites.includes(influencer.id);
  const promotion = PROMOTIONS.find((item) => item.id === 'reel') ?? getPromotion('reel');
  const selectedPrice = getPromotionPrice(influencer, promotion.id);
  const hasRating = influencer.reviews > 0 && influencer.rating > 0;
  const hasPortfolio = influencer.portfolio.length > 0;
  const reviewPercent = (rating: number) => reviews.length
    ? Math.round((reviews.filter((review) => review.rating === rating).length / reviews.length) * 100)
    : 0;

  const shareCreator = async () => {
    try {
      await Share.share({
        message: `Check out ${influencer.name} on CreatorBook — ${influencer.followers} followers${hasRating ? `, ${influencer.rating.toFixed(1)} rating` : ''}. Starting at ${formatCurrency(influencer.price)}.`,
      });
    } catch {
      showToast('Sharing is unavailable right now');
    }
  };

  const openPortfolio = () =>
    router.push({ pathname: '/portfolio/[id]', params: { id: influencer.id } });

  const book = () => {
    startBooking(influencer.id, promotion.id);
    router.push('/booking/promotion');
  };

  return (
    <>
      <Screen
        safeTop={false}
        padded={false}
        contentStyle={{ paddingBottom: 118 }}
        footer={
          <View style={styles.footerInner}>
            <View style={{ flex: 1 }}>
              <Button
                label={`Book Now · ${formatCurrency(selectedPrice)}`}
                onPress={book}
                iconRight={<ChevronRight size={18} color={colors.white} />}
              />
              <Text style={styles.footerNote}>Send a booking request to this creator</Text>
            </View>
          </View>
        }
      >
        <StatusBar style="light" />
        <View style={styles.cover}>
          <Image source={influencer.cover} style={StyleSheet.absoluteFill as never} contentFit="cover" />
          <LinearGradient
            colors={['rgba(15,23,42,0.5)', 'rgba(15,23,42,0.04)', 'rgba(15,23,42,0.35)']}
            style={StyleSheet.absoluteFill as never}
          />
          <View style={[styles.coverActions, { top: insets.top + 10 }]}>
            <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))} style={styles.coverButton}>
              <ChevronLeft size={21} color={colors.ink} />
            </Pressable>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable onPress={shareCreator} style={styles.coverButton}>
                <Share2 size={18} color={colors.ink} />
              </Pressable>
              <Pressable
                  onPress={() => {
                    void toggleFavorite(influencer.id)
                      .then(() => showToast(isFavorite ? 'Removed from favourites' : 'Saved to favourites'))
                      .catch((error) => showToast(error instanceof Error ? error.message : 'Unable to update favourites'));
                }}
                style={styles.coverButton}
              >
                <Heart
                  size={18}
                  color={isFavorite ? colors.danger : colors.ink}
                  fill={isFavorite ? colors.danger : 'transparent'}
                />
              </Pressable>
            </View>
          </View>
          <View style={styles.verifiedChip}>
            <ShieldCheck size={12} color={colors.white} />
            <Text style={styles.verifiedChipText}>Verified creator</Text>
          </View>
        </View>

        <View style={styles.profileBody}>
          <View style={styles.avatarRow}>
            <View style={styles.avatarOverlap}>
              <Avatar source={influencer.image} size={91} ring />
            </View>
            <View style={styles.quickStats}>
              <View style={styles.quickStat}>
                <Text style={styles.quickValue}>{influencer.responseTime}</Text>
                <Text style={styles.quickLabel}>Response time</Text>
              </View>
              <View style={styles.quickDivider} />
              <View style={styles.quickStat}>
                <Text style={styles.quickValue}>{influencer.completedProjects}</Text>
                <Text style={styles.quickLabel}>Campaigns</Text>
              </View>
            </View>
          </View>

          <View style={styles.nameRow}>
            <Text style={styles.name}>{influencer.name}</Text>
            {influencer.verified ? <BadgeCheck size={21} color={colors.primary} fill={colors.primarySoft} /> : null}
          </View>
          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <MapPin size={12} color={colors.muted} />
              <Text style={styles.metaText}>{influencer.city}</Text>
            </View>
            <View style={styles.metaDot} />
            <View style={styles.metaItem}>
              <Camera size={12} color={colors.muted} />
              <Text style={styles.metaText}>{influencer.handle}</Text>
            </View>
          </View>

          {hasRating ? (
            <Pressable onPress={() => setReviewsVisible(true)} style={styles.ratingBar}>
              <View style={styles.ratingScore}>
                <Star size={17} color="#F59E0B" fill="#F59E0B" />
                <Text style={styles.ratingBig}>{influencer.rating.toFixed(1)}</Text>
              </View>
              <Text style={styles.ratingReviews}>{influencer.reviews.toLocaleString('en-IN')} reviews</Text>
              <View style={styles.ratingDivider} />
              <Text style={styles.ratingHint}>Top rated in {influencer.city}</Text>
              <ChevronRight size={15} color={colors.mutedLight} style={{ marginLeft: 'auto' }} />
            </Pressable>
          ) : null}

          <View style={styles.statsCard}>
            {[
              { label: 'Followers', value: influencer.followers },
              { label: 'Avg. views', value: influencer.avgViews },
              { label: 'Engagement', value: influencer.engagement },
            ].map((stat, index) => (
              <React.Fragment key={stat.label}>
                {index > 0 ? <View style={styles.statDivider} /> : null}
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{stat.value}</Text>
                  <Text style={styles.statLabel}>{stat.label}</Text>
                </View>
              </React.Fragment>
            ))}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>About creator</Text>
            <Text style={styles.aboutText}>{influencer.about}</Text>
            <View style={styles.chipRow}>
              {influencer.languages.map((language) => (
                <Chip key={language} label={language} size="sm" />
              ))}
              <Chip label={`${influencer.engagement} engagement`} size="sm" selected />
            </View>
          </View>

          {hasPortfolio ? (
            <View style={styles.section}>
              <SectionHeader
                title="Portfolio"
                subtitle={`${influencer.portfolio.length} portfolio items`}
                action="View all"
                onPress={openPortfolio}
              />
              <View style={styles.portfolioRow}>
                {influencer.portfolio.slice(0, 3).map((image, index) => {
                  const video = isVideoUrl(image.uri);
                  const poster = video ? videoThumbnailUrl(image.uri) : image.uri;
                  return (
                    <Pressable
                      key={index}
                      onPress={openPortfolio}
                      style={[styles.portfolioImageWrap, index === 0 && styles.portfolioImageWide]}
                    >
                      {poster ? (
                        <Image source={{ uri: poster }} style={styles.portfolioImage} contentFit="cover" />
                      ) : (
                        <View style={styles.portfolioVideoFallback}>
                          <Video size={20} color={colors.white} />
                        </View>
                      )}
                      {video ? (
                        <View style={styles.portfolioPlay}>
                          <View style={styles.playCircle}>
                            <Play size={10} color={colors.white} fill={colors.white} />
                          </View>
                        </View>
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          <View style={styles.section}>
            <SectionHeader
              title="Promotion package"
              subtitle="Shoot · Edit · Post"
            />
            <View style={styles.packageCard}>
              <View style={styles.packageTop}>
                <View style={styles.packageIcon}>
                  <Camera size={19} color={colors.white} strokeWidth={1.9} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.packageTitle}>{promotion.name}</Text>
                  <Text style={styles.packageSub}>{promotion.subtitle} · {promotion.duration}</Text>
                </View>
                <Text style={styles.packagePrice}>{formatCurrency(selectedPrice)}</Text>
              </View>
              <Text style={styles.packageDescription}>{promotion.description}</Text>
              <View style={styles.includesList}>
                {promotion.includes.map((item) => (
                  <View key={item} style={styles.includeRow}>
                    <Check size={12} color={colors.success} strokeWidth={2.6} />
                    <Text style={styles.includeText}>{item}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>

          <InfoBanner
            icon={<Camera size={16} color={colors.primary} />}
            title="Shoot · Edit · Post"
            message="Creator makes a reel at your business and tags you when posting."
          />

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Why book {influencer.name.split(' ')[0]}?</Text>
            <View style={styles.whyGrid}>
              {[
                { icon: <ShieldCheck size={15} color={colors.success} />, label: 'Identity verified' },
                { icon: <Clock3 size={15} color={colors.primary} />, label: influencer.responseTime ? `Responds ${influencer.responseTime}` : 'Response time varies' },
                { icon: <Sparkles size={15} color={colors.purple} />, label: 'High-quality content' },
                { icon: <MapPin size={15} color={colors.warning} />, label: 'Local to your city' },
              ].map((item) => (
                <View key={item.label} style={styles.whyItem}>
                  {item.icon}
                  <Text style={styles.whyText}>{item.label}</Text>
                </View>
              ))}
            </View>
          </View>

          {hasRating ? (
            <Pressable
              onPress={() => setReviewsVisible(true)}
              style={styles.reviewPreview}
            >
              <View style={styles.reviewAvatar}><Star size={16} color="#F59E0B" fill="#F59E0B" /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.reviewName}>{influencer.rating.toFixed(1)} average rating</Text>
                <Text style={styles.reviewText}>{influencer.reviews.toLocaleString('en-IN')} ratings · View written reviews</Text>
              </View>
              <ChevronRight size={16} color={colors.mutedLight} />
            </Pressable>
          ) : null}
        </View>
      </Screen>

      {hasRating ? <BottomSheet
        visible={reviewsVisible}
        onClose={() => setReviewsVisible(false)}
        title={`Reviews · ${influencer.rating}`}
        subtitle={`${influencer.reviews.toLocaleString('en-IN')} ratings from businesses`}
      >
        <View style={styles.reviewSummary}>
          <View style={styles.reviewScoreBox}>
            <Text style={styles.reviewScore}>{influencer.rating.toFixed(1)}</Text>
            <View style={styles.starsSmall}>
              {[0, 1, 2, 3, 4].map((index) => (
                <Star key={index} size={10} color="#F59E0B" fill="#F59E0B" />
              ))}
            </View>
            <Text style={styles.reviewCount}>{influencer.reviews.toLocaleString('en-IN')} reviews</Text>
          </View>
          <View style={styles.ratingBars}>
            {[5, 4, 3, 2, 1].map((rating, index) => (
              <View key={rating} style={styles.ratingBarRow}>
                <Text style={styles.barRating}>{rating}</Text>
                <View style={styles.barTrack}>
                <View style={[styles.barFill, { width: `${reviewPercent(rating)}%` }]} />
                </View>
                <Text style={styles.barPercent}>{reviewPercent(rating)}%</Text>
              </View>
            ))}
          </View>
        </View>
        {reviews.length === 0 ? <Text style={styles.reviewBody}>No written reviews yet.</Text> : null}
        {reviews.map((review) => (
          <View key={review.id} style={styles.reviewCard}>
            <View style={styles.reviewHeader}>
              <View style={styles.reviewAvatar}><Text style={styles.reviewInitials}>{review.name.split(' ').map((part) => part[0]).join('')}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.reviewName}>{review.name}</Text>
                <Text style={styles.reviewBusiness}>{review.businessName} · {review.date}</Text>
              </View>
              <Rating value={review.rating} size={10.5} showReviews={false} />
            </View>
            <Text style={styles.reviewBody}>{review.text}</Text>
          </View>
        ))}
      </BottomSheet> : null}
    </>
  );
}

const styles = StyleSheet.create({
  cover: { height: 228, backgroundColor: colors.primarySoft, overflow: 'hidden' },
  coverActions: {
    position: 'absolute',
    left: 18,
    right: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 4,
  },
  coverButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadowSoft,
  },
  verifiedChip: {
    position: 'absolute',
    right: 17,
    bottom: 17,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(15,23,42,0.55)',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  verifiedChipText: { fontFamily: font.semibold, fontSize: 8.5, color: colors.white },

  profileBody: { paddingHorizontal: 20 },
  avatarRow: { flexDirection: 'row', alignItems: 'flex-end', marginTop: -39, marginBottom: 10 },
  avatarOverlap: {
    borderRadius: 50,
    shadowColor: colors.ink,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.15,
    shadowRadius: 9,
    elevation: 4,
  },
  quickStats: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 12,
    marginBottom: 3,
    paddingLeft: 12,
  },
  quickStat: { alignItems: 'flex-end' },
  quickValue: { fontFamily: font.bold, fontSize: 11, color: colors.inkSoft },
  quickLabel: { fontFamily: font.regular, fontSize: 8.5, color: colors.muted, marginTop: 1 },
  quickDivider: { width: 1, height: 22, backgroundColor: colors.line },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  name: { fontFamily: font.extraBold, fontSize: 25, color: colors.ink, letterSpacing: -0.9 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 5, flexWrap: 'wrap' },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  metaText: { fontFamily: font.medium, fontSize: 10.5, color: colors.muted },
  metaDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: colors.mutedLight, marginHorizontal: 2 },
  ratingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 13,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
  },
  ratingScore: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ratingBig: { fontFamily: font.extraBold, fontSize: 14, color: colors.ink },
  ratingReviews: { fontFamily: font.medium, fontSize: 9.5, color: colors.muted },
  ratingDivider: { width: 1, height: 14, backgroundColor: colors.line },
  ratingHint: { fontFamily: font.semibold, fontSize: 9, color: colors.primary },
  statsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 15,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    borderRadius: radius.lg,
    paddingVertical: 14,
    ...shadowSoft,
  },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { fontFamily: font.extraBold, fontSize: 16, color: colors.ink, letterSpacing: -0.4 },
  statLabel: { fontFamily: font.medium, fontSize: 9.5, color: colors.muted, marginTop: 2 },
  statDivider: { width: 1, height: 26, backgroundColor: colors.line },

  section: { marginTop: 25 },
  sectionTitle: { fontFamily: font.bold, fontSize: 17, color: colors.ink, letterSpacing: -0.35, marginBottom: 9 },
  aboutText: { fontFamily: font.regular, fontSize: 12, lineHeight: 19, color: colors.body },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },

  portfolioRow: { flexDirection: 'row', gap: 8, height: 136 },
  portfolioImageWrap: { flex: 1, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.primarySoft },
  portfolioImageWide: { flex: 1.5 },
  portfolioImage: { width: '100%', height: '100%' },
  portfolioVideoFallback: {
    width: '100%',
    height: '100%',
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  portfolioPlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  portfolioOverlay: {
    position: 'absolute',
    left: 7,
    bottom: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  playCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(15,23,42,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  portfolioViews: { fontFamily: font.semibold, fontSize: 8, color: colors.white },

  packageCard: {
    padding: 13,
    borderRadius: radius.md,
    borderWidth: 1.2,
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  packageTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  packageIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  packageTitle: { fontFamily: font.bold, fontSize: 12.5, color: colors.ink },
  packageSub: { fontFamily: font.regular, fontSize: 9, color: colors.muted, marginTop: 2 },
  packagePrice: { fontFamily: font.extraBold, fontSize: 15, color: colors.primaryDark, letterSpacing: -0.3 },
  packageDescription: { fontFamily: font.regular, fontSize: 9.5, lineHeight: 14, color: colors.body, marginTop: 10 },
  includesList: { gap: 6, marginTop: 10 },
  includeRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  includeText: { fontFamily: font.medium, fontSize: 9.5, color: colors.inkSoft },

  whyGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 2 },
  whyItem: {
    width: '48.6%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    padding: 10,
    backgroundColor: colors.surface,
    borderRadius: radius.sm,
  },
  whyText: { fontFamily: font.medium, fontSize: 10, color: colors.inkSoft },

  reviewPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    padding: 12,
    marginTop: 24,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.lineSoft,
  },
  reviewAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewInitials: { fontFamily: font.bold, fontSize: 10, color: colors.primary },
  reviewTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  reviewName: { fontFamily: font.semibold, fontSize: 10.5, color: colors.ink },
  starsSmall: { flexDirection: 'row', gap: 1 },
  reviewText: { fontFamily: font.regular, fontSize: 9.5, lineHeight: 14, color: colors.muted, marginTop: 3 },

  reviewSummary: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.md, padding: 13, marginBottom: 6 },
  reviewScoreBox: { alignItems: 'center', justifyContent: 'center', paddingRight: 18, borderRightWidth: 1, borderRightColor: colors.line, gap: 4 },
  reviewScore: { fontFamily: font.extraBold, fontSize: 29, color: colors.ink, letterSpacing: -1 },
  reviewCount: { fontFamily: font.medium, fontSize: 8.5, color: colors.muted },
  ratingBars: { flex: 1, paddingLeft: 15, justifyContent: 'center', gap: 3 },
  ratingBarRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  barRating: { fontFamily: font.medium, fontSize: 8, color: colors.muted, width: 8 },
  barTrack: { flex: 1, height: 4, backgroundColor: colors.line, borderRadius: 2, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: '#F59E0B', borderRadius: 2 },
  barPercent: { fontFamily: font.medium, fontSize: 7.5, color: colors.muted, width: 22, textAlign: 'right' },
  reviewCard: { paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  reviewHeader: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  reviewBusiness: { fontFamily: font.regular, fontSize: 9, color: colors.muted, marginTop: 2 },
  reviewBody: { fontFamily: font.regular, fontSize: 11, lineHeight: 17, color: colors.body, marginTop: 9 },

  footerInner: { flexDirection: 'row', alignItems: 'center', gap: 10, width: '100%', maxWidth: 480, alignSelf: 'center' },
  chatButton: {
    width: 54,
    height: 54,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: '#C7DDFB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerNote: { fontFamily: font.medium, fontSize: 8, color: colors.muted, textAlign: 'center', marginTop: 5 },
});
