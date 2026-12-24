/**
 * Splash/entry route: animated launch screen that routes to onboarding or the main app.
 */
import React, { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Play, Sparkles, Star } from 'lucide-react-native';
import { colors, font, radius } from '@/constants/theme';
import { MarketplaceBannerArt } from '@/components/MarketplaceBannerArt';
import { useApp } from '@/context/AppContext';
import { api, mediaUrl } from '@/services/api';

export default function SplashRoute() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { authenticated, authLoading } = useApp();
  const [progress] = useState(() => new Animated.Value(0));
  const [minElapsed, setMinElapsed] = useState(false);
  const [heroImage, setHeroImage] = useState('');

  useEffect(() => {
    Animated.timing(progress, {
      toValue: 1,
      duration: 2200,
      useNativeDriver: false,
    }).start();
    const timer = setTimeout(() => setMinElapsed(true), 2500);
    return () => clearTimeout(timer);
  }, [progress]);

  useEffect(() => {
    let active = true;
    api
      .public<any[]>('/influencers?limit=1&sort=popular')
      .then((response) => {
        const first = response.data[0];
        if (active && first?.image) setHeroImage(mediaUrl(first.image));
      })
      .catch(() => {
        // Keep the branded placeholder when creators cannot be loaded.
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!minElapsed || authLoading) return;
    router.replace(authenticated ? '/home' : '/welcome');
  }, [minElapsed, authLoading, authenticated, router]);

  const width = progress.interpolate({ inputRange: [0, 1], outputRange: ['8%', '48%'] });

  return (
    <View style={styles.container}>
      <View style={styles.circleOne} />
      <View style={styles.circleTwo} />
      <View style={styles.circleThree} />

      <View style={[styles.content, { paddingTop: insets.top + 52 }]}>
        <View style={styles.brand}>
          <View style={styles.mark}>
            <Play size={24} color={colors.primary} fill={colors.primary} strokeWidth={1} style={{ marginLeft: 2 }} />
            <Sparkles
              size={12}
              color={colors.primary}
              fill={colors.primary}
              strokeWidth={0}
              style={{ position: 'absolute', top: 8, right: 8 }}
            />
          </View>
          <Text style={styles.brandName}>
            Creator<Text style={{ color: '#BFDBFE' }}>Book</Text>
          </Text>
          <Text style={styles.tagline}>Find · Book · Grow</Text>
        </View>

        <View style={styles.heroWrap}>
          <View style={styles.heroHalo} />
          <View style={styles.heroHaloTwo} />
          <View style={styles.imageRing}>
            {heroImage ? (
              <Image source={{ uri: heroImage }} style={styles.heroImage} contentFit="cover" transition={400} />
            ) : (
              <MarketplaceBannerArt />
            )}
            <LinearGradient
              colors={['transparent', 'rgba(29,78,216,0.55)']}
              style={StyleSheet.absoluteFill as any}
            />
          </View>
          <View style={styles.floatingCard}>
            <View style={styles.floatingIcon}>
              <Star size={13} color="#F59E0B" fill="#F59E0B" />
            </View>
            <View>
              <Text style={styles.floatingValue}>Local creators</Text>
              <Text style={styles.floatingLabel}>For your business</Text>
            </View>
          </View>
          <View style={styles.floatingFollowers}>
            <View style={styles.smallDots}>
              <View style={[styles.miniAvatar, { backgroundColor: '#FDE68A' }]} />
              <View style={[styles.miniAvatar, { backgroundColor: '#BFDBFE', marginLeft: -7 }]} />
              <View style={[styles.miniAvatar, { backgroundColor: '#DDD6FE', marginLeft: -7 }]} />
            </View>
            <Text style={styles.followersText}>Discover creators</Text>
          </View>
        </View>

        <View style={styles.bottom}>
          <Text style={styles.headline}>Find local creators.{'\n'}Grow your business.</Text>
          <Text style={styles.description}>Discover local creators. Grow your business with stories that people trust.</Text>
          <View style={styles.loaderTrack}>
            <Animated.View style={[styles.loaderFill, { width }]} />
          </View>
          <Text style={styles.loadingText}>Getting things ready…</Text>
        </View>
      </View>

      <Pressable
        onPress={() => router.replace(authenticated ? '/home' : '/welcome')}
        style={[styles.skip, { top: insets.top + 12 }]}
        hitSlop={10}
      >
        <Text style={styles.skipText}>Skip</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.primaryDark, overflow: 'hidden' },
  content: { flex: 1, paddingHorizontal: 26, paddingBottom: 28 },
  circleOne: {
    position: 'absolute',
    width: 420,
    height: 420,
    borderRadius: 210,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
    top: -190,
    right: -160,
  },
  circleTwo: {
    position: 'absolute',
    width: 310,
    height: 310,
    borderRadius: 155,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    top: -130,
    right: -100,
  },
  circleThree: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(96,165,250,0.16)',
    bottom: 90,
    left: -120,
  },
  brand: { alignItems: 'center' },
  mark: {
    width: 56,
    height: 56,
    borderRadius: 17,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  brandName: {
    color: colors.white,
    fontFamily: font.extraBold,
    fontSize: 32,
    letterSpacing: -1.4,
  },
  tagline: {
    color: 'rgba(255,255,255,0.66)',
    fontFamily: font.semibold,
    fontSize: 11,
    letterSpacing: 2.2,
    textTransform: 'uppercase',
    marginTop: 5,
  },
  heroWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  heroHalo: {
    position: 'absolute',
    width: 285,
    height: 285,
    borderRadius: 143,
    backgroundColor: 'rgba(255,255,255,0.075)',
  },
  heroHaloTwo: {
    position: 'absolute',
    width: 330,
    height: 330,
    borderRadius: 165,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  imageRing: {
    width: 238,
    height: 305,
    borderRadius: 119,
    overflow: 'hidden',
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.68)',
    backgroundColor: colors.primary,
  },
  heroImage: { width: '100%', height: '100%' },
  heroPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  floatingCard: {
    position: 'absolute',
    right: 0,
    top: '27%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.white,
    padding: 10,
    borderRadius: 14,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 14,
    elevation: 5,
  },
  floatingIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingValue: { fontFamily: font.bold, fontSize: 11, color: colors.ink },
  floatingLabel: { fontFamily: font.medium, fontSize: 9, color: colors.muted, marginTop: 1 },
  floatingFollowers: {
    position: 'absolute',
    left: -4,
    bottom: '16%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(15,23,42,0.55)',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  smallDots: { flexDirection: 'row', alignItems: 'center' },
  miniAvatar: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: colors.primaryDark },
  followersText: { fontFamily: font.semibold, fontSize: 9.5, color: colors.white },
  bottom: { paddingTop: 4 },
  headline: {
    color: colors.white,
    fontFamily: font.extraBold,
    fontSize: 27,
    lineHeight: 33,
    letterSpacing: -1,
    textAlign: 'center',
  },
  description: {
    color: 'rgba(255,255,255,0.68)',
    fontFamily: font.regular,
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 9,
    paddingHorizontal: 16,
  },
  loaderTrack: {
    width: '100%',
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.17)',
    borderRadius: 2,
    marginTop: 22,
    overflow: 'hidden',
  },
  loaderFill: { height: '100%', backgroundColor: colors.white, borderRadius: 2 },
  loadingText: {
    color: 'rgba(255,255,255,0.55)',
    fontFamily: font.medium,
    fontSize: 9.5,
    textAlign: 'center',
    marginTop: 9,
  },
  skip: { position: 'absolute', right: 22, paddingHorizontal: 13, paddingVertical: 7, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.12)' },
  skipText: { fontFamily: font.semibold, fontSize: 11, color: colors.white },
});
