/**
 * Creator portfolio screen: grid of photos/videos with fullscreen viewer and video playback.
 */
import React, { useState } from 'react';
import { Modal, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { BadgeCheck, ChevronLeft, Heart, Play, Share2, Video, X } from 'lucide-react-native';
import { AppHeader, Avatar, Screen } from '@/components/ui';
import { PortfolioVideo } from '@/components/PortfolioVideo';
import { useApp } from '@/context/AppContext';
import { colors, font, radius } from '@/constants/theme';
import { isVideoUrl, videoThumbnailUrl } from '@/utils/media';

export default function PortfolioScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { favorites, toggleFavorite, showToast, influencers: INFLUENCERS } = useApp();
  const creator = INFLUENCERS.find((item) => item.id === id);
  const [viewer, setViewer] = useState<number | null>(null);

  if (!creator) {
    return (
      <Screen>
        <AppHeader title="Portfolio" />
        <Text style={{ marginTop: 40, fontFamily: font.bold }}>Creator not found</Text>
      </Screen>
    );
  }

  const isFavorite = favorites.includes(creator.id);
  const items = creator.portfolio.map((image, index) => ({
    image,
    index,
    video: isVideoUrl(image.uri),
    poster: isVideoUrl(image.uri) ? videoThumbnailUrl(image.uri) : image.uri,
  }));
  const activeItem = viewer !== null ? creator.portfolio[viewer] : null;
  const activeVideo = isVideoUrl(activeItem?.uri);

  const share = async () => {
    try {
      await Share.share({ message: `View ${creator.name}'s portfolio on CreatorBook.` });
    } catch {
      showToast('Sharing is unavailable');
    }
  };

  return (
    <>
      <Screen padded={false}>
        <View style={{ paddingHorizontal: 20 }}>
          <AppHeader title="Portfolio" onBack={() => (router.canGoBack() ? router.back() : router.replace('/home'))} right={
            <Pressable
              onPress={() => {
                void toggleFavorite(creator.id)
                  .then(() => showToast(isFavorite ? 'Removed from favourites' : 'Saved to favourites'))
                  .catch((error) => showToast(error instanceof Error ? error.message : 'Unable to update favourites'));
              }}
              style={styles.headerAction}
            >
              <Heart size={17} color={isFavorite ? colors.danger : colors.ink} fill={isFavorite ? colors.danger : 'transparent'} />
            </Pressable>
          } />
        </View>

        <View style={styles.creatorStrip}>
          <Avatar source={creator.image} size={55} ring />
          <View style={{ flex: 1 }}>
            <View style={styles.nameRow}>
              <Text style={styles.name}>{creator.name}</Text>
              {creator.verified ? <BadgeCheck size={15} color={colors.primary} fill={colors.primarySoft} /> : null}
            </View>
            <Text style={styles.handle}>{creator.handle} · {creator.city}</Text>
          </View>
          <View style={styles.creatorStat}>
            <Text style={styles.creatorStatValue}>{creator.avgViews}</Text>
            <Text style={styles.creatorStatLabel}>avg views</Text>
          </View>
        </View>

        <View style={styles.introRow}>
          <View>
            <Text style={styles.title}>Content that converts</Text>
            <Text style={styles.subtitle}>A snapshot of recent brand collaborations.</Text>
          </View>
          <Pressable onPress={share} style={styles.shareButton}><Share2 size={16} color={colors.primary} /></Pressable>
        </View>

        <View style={styles.grid}>
          {items.map((item) => (
            <Pressable
              key={`${item.index}`}
              onPress={() => setViewer(item.index)}
              style={({ pressed }) => [styles.tile, pressed && { opacity: 0.88 }]}
            >
              {item.poster ? (
                <Image source={{ uri: item.poster }} style={styles.tileImage} contentFit="cover" transition={250} />
              ) : (
                <View style={styles.tileVideoFallback}>
                  <Video size={28} color={colors.white} />
                </View>
              )}
              <View style={styles.tileShade} />
              {item.video ? (
                <View style={styles.playWrap}>
                  <View style={styles.centerPlay}>
                    <Play size={13} color={colors.white} fill={colors.white} />
                  </View>
                </View>
              ) : null}
              <View style={styles.tileBottom}>
                <Text style={styles.tileBrand}>{item.video ? 'Video' : 'Portfolio item'}</Text>
                <Text style={styles.tileCity}>{creator.city}</Text>
              </View>
            </Pressable>
          ))}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Contact the creator to discuss your campaign requirements.</Text>
        </View>
      </Screen>

      <Modal
        visible={viewer !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setViewer(null)}
      >
        <View style={styles.viewerWrap}>
          {viewer !== null && activeItem ? (
            <>
              {activeVideo ? (
                <PortfolioVideo key={activeItem.uri} uri={activeItem.uri ?? ''} style={styles.viewerVideo} />
              ) : (
                <Image source={activeItem} style={styles.viewerImage} contentFit="contain" />
              )}
              <View style={styles.viewerHeader}>
                <Pressable onPress={() => setViewer(null)} style={styles.viewerButton}>
                  <X size={20} color={colors.white} />
                </Pressable>
                <View style={{ flex: 1 }}>
                  <Text style={styles.viewerTitle}>{creator.name}</Text>
                  <Text style={styles.viewerSubtitle}>Portfolio</Text>
                </View>
                <Pressable onPress={() => setViewer((current) => (current !== null ? (current + 1) % creator.portfolio.length : 0))} style={styles.viewerButton}>
                  <ChevronLeft size={20} color={colors.white} style={{ transform: [{ rotate: '180deg' }] }} />
                </Pressable>
              </View>
              <View style={styles.viewerFooter}>
                <Text style={styles.viewerCounter}>{(viewer ?? 0) + 1} / {creator.portfolio.length}</Text>
                <Pressable onPress={share} style={styles.viewerShare}>
                  <Share2 size={16} color={colors.white} />
                  <Text style={styles.viewerShareText}>Share</Text>
                </Pressable>
              </View>
            </>
          ) : null}
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  headerAction: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  creatorStrip: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 20, paddingBottom: 14 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  name: { fontFamily: font.bold, fontSize: 15, color: colors.ink },
  handle: { fontFamily: font.medium, fontSize: 10.5, color: colors.muted, marginTop: 3 },
  creatorStat: { alignItems: 'flex-end' },
  creatorStatValue: { fontFamily: font.extraBold, fontSize: 15, color: colors.ink },
  creatorStatLabel: { fontFamily: font.medium, fontSize: 8.5, color: colors.muted },
  introRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginTop: 7 },
  title: { fontFamily: font.extraBold, fontSize: 21, color: colors.ink, letterSpacing: -0.6 },
  subtitle: { fontFamily: font.regular, fontSize: 11, color: colors.muted, marginTop: 4 },
  shareButton: { marginLeft: 'auto', width: 34, height: 34, borderRadius: 11, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  tabs: { flexDirection: 'row', gap: 3, marginTop: 18, marginHorizontal: 20, backgroundColor: colors.surface, borderRadius: 11, padding: 3 },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 8, borderRadius: 9 },
  tabActive: { backgroundColor: colors.white, shadowColor: colors.ink, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 5, elevation: 1 },
  tabText: { fontFamily: font.semibold, fontSize: 10.5, color: colors.muted },
  tabTextActive: { color: colors.ink },
  tabCount: { fontFamily: font.bold, fontSize: 8, color: colors.mutedLight },
  tabCountActive: { color: colors.primary },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 20, marginTop: 15 },
  tile: { width: '48.7%', aspectRatio: 0.79, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.primarySoft },
  tileImage: { width: '100%', height: '100%' },
  tileVideoFallback: { width: '100%', height: '100%', backgroundColor: '#0F172A', alignItems: 'center', justifyContent: 'center' },
  tileShade: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15,23,42,0.18)' },
  tileTopRow: { position: 'absolute', top: 7, left: 7, right: 7, flexDirection: 'row', justifyContent: 'space-between' },
  reelPill: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: 'rgba(15,23,42,0.56)', paddingHorizontal: 6, paddingVertical: 3, borderRadius: 5 },
  reelText: { fontFamily: font.bold, fontSize: 7, color: colors.white, letterSpacing: 0.4 },
  viewPill: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: 'rgba(15,23,42,0.5)', paddingHorizontal: 6, paddingVertical: 3, borderRadius: 5 },
  viewText: { fontFamily: font.semibold, fontSize: 7, color: colors.white },
  tileBottom: { position: 'absolute', left: 8, right: 8, bottom: 7 },
  tileBrand: { fontFamily: font.semibold, fontSize: 9, color: colors.white },
  tileCity: { fontFamily: font.regular, fontSize: 7.5, color: 'rgba(255,255,255,0.72)', marginTop: 1 },
  playWrap: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
  centerPlay: { width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(15,23,42,0.58)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)' },
  footer: { alignItems: 'center', gap: 9, paddingHorizontal: 20, paddingTop: 24, paddingBottom: 10 },
  footerText: { fontFamily: font.regular, fontSize: 10.5, color: colors.muted, textAlign: 'center', lineHeight: 16 },

  viewerWrap: { flex: 1, backgroundColor: 'rgba(3,7,18,0.98)', justifyContent: 'center' },
  viewerImage: { width: '100%', height: '72%' },
  viewerVideo: { width: '100%', height: '72%' },
  viewerHeader: { position: 'absolute', top: 55, left: 18, right: 18, flexDirection: 'row', alignItems: 'center', gap: 10 },
  viewerButton: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.13)', alignItems: 'center', justifyContent: 'center' },
  viewerTitle: { fontFamily: font.bold, fontSize: 13, color: colors.white },
  viewerSubtitle: { fontFamily: font.regular, fontSize: 9, color: 'rgba(255,255,255,0.55)', marginTop: 2 },
  viewerFooter: { position: 'absolute', bottom: 44, left: 22, right: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  viewerCounter: { fontFamily: font.semibold, fontSize: 11, color: 'rgba(255,255,255,0.7)' },
  viewerShare: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.primary, paddingHorizontal: 13, paddingVertical: 8, borderRadius: 20 },
  viewerShareText: { fontFamily: font.bold, fontSize: 10, color: colors.white },
});
