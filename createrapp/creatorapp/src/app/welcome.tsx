/**
 * Onboarding/welcome screen with live catalog preview (video URLs use their poster frame, never rendered as images).
 */
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRight, Sparkles, TrendingUp } from 'lucide-react-native';
import { AppText, Badge, Button } from '@/components/ui';
import { CreatorWelcomeArt } from '@/components/CreatorWelcomeArt';
import { colors, font, gradients, radius, shadow } from '@/constants/theme';
import { api } from '@/services/api';

interface PlatformStats {
  creators: number;
  businesses: number;
  completedCampaigns: number;
  avgRating: number;
}

interface CreatorPreview {
  name: string;
  image?: string;
  price?: number;
  portfolio?: string[];
}

export default function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [creators, setCreators] = useState<CreatorPreview[]>([]);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.public<PlatformStats>('/stats'),
      api.public<CreatorPreview[]>('/influencers?limit=2&sort=popular'),
    ])
      .then(([statsResponse, creatorsResponse]) => {
        if (!active) return;
        setStats(statsResponse.data);
        setCreators(creatorsResponse.data || []);
      })
      .catch(() => {
        // Welcome screen still works if live platform data is unavailable.
      });
    return () => {
      active = false;
    };
  }, []);

  const mainCreator = creators[0];
  const minPrice = creators.reduce<number | null>((lowest, creator) => {
    if (typeof creator.price !== 'number' || creator.price <= 0) return lowest;
    return lowest === null || creator.price < lowest ? creator.price : lowest;
  }, null);

  return (
    <View style={styles.root}>
      <LinearGradient colors={gradients.hero} style={styles.background} />
      <View style={[styles.orb, styles.orbOne]} />
      <View style={[styles.orb, styles.orbTwo]} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 18, paddingBottom: insets.bottom + 22 },
        ]}
        showsVerticalScrollIndicator
      >
        <View style={styles.brandRow}>
          <View style={styles.logo}>
            <Sparkles size={18} color={colors.white} strokeWidth={2.4} />
          </View>
          <View>
            <AppText style={styles.brandName}>CreatorBook</AppText>
            <AppText style={styles.brandTag}>STUDIO</AppText>
          </View>
        </View>

        <View style={styles.hero}>
          <Badge label="FOR CREATORS" tone="dark" style={styles.heroBadge} />
          <AppText style={styles.headline}>
            Create.{'\n'}Post.{'\n'}
            <AppText style={styles.headlineAccent}>Get paid.</AppText>
          </AppText>
          <AppText style={styles.subhead}>
            Turn your reels into a real business. Accept shoots from local brands, deliver great content and get paid
            every week.
          </AppText>
        </View>

        <View style={styles.previewWrap}>
          <View style={styles.imageStack}>
            <View style={[styles.previewImage, styles.previewBack, styles.artBack]}>
              <CreatorWelcomeArt width={98} height={130} />
            </View>
            <View style={styles.previewImage}>
              <CreatorWelcomeArt width={112} height={148} />
            </View>
            {mainCreator ? (
              <View style={styles.livePill}>
                <View style={styles.liveDot} />
                <AppText style={styles.liveText}>{mainCreator.name}</AppText>
              </View>
            ) : null}
          </View>

          <View style={styles.earningCard}>
            <View style={styles.earningIcon}>
              <TrendingUp size={16} color={colors.success} />
            </View>
            <View style={{ flex: 1 }}>
              <AppText style={styles.earningLabel}>
                {minPrice !== null ? 'Creators charge from' : 'Your rates'}
              </AppText>
              <AppText style={styles.earningValue}>
                {minPrice !== null ? `₹${minPrice.toLocaleString('en-IN')}` : 'You decide'}
              </AppText>
            </View>
          </View>
        </View>

        <View style={styles.socialRow}>
          <View style={styles.socialItem}>
            <AppText style={styles.socialValue}>
              {stats ? stats.creators.toLocaleString('en-IN') : '—'}
            </AppText>
            <AppText style={styles.socialLabel}>Creators onboard</AppText>
          </View>
          <View style={styles.separator} />
          <View style={styles.socialItem}>
            <AppText style={styles.socialValue}>
              {stats ? stats.completedCampaigns.toLocaleString('en-IN') : '—'}
            </AppText>
            <AppText style={styles.socialLabel}>Shoots completed</AppText>
          </View>
          <View style={styles.separator} />
          <View style={styles.socialItem}>
            <AppText style={styles.socialValue}>
              {stats && stats.avgRating > 0 ? `${stats.avgRating.toFixed(1)}★` : '—'}
            </AppText>
            <AppText style={styles.socialLabel}>Avg. rating</AppText>
          </View>
        </View>

        <View style={{ flex: 1 }} />

        <Button
          label="Create creator account"
          onPress={() => router.push('/signup')}
          size="lg"
          icon={<Sparkles size={18} color={colors.white} />}
          style={{ marginBottom: 10 }}
        />
        <Pressable
          onPress={() => router.push('/login')}
          style={({ pressed }) => [styles.loginLink, pressed && { opacity: 0.7 }]}
          accessibilityRole="button"
        >
          <AppText style={styles.loginText}>I already have an account</AppText>
          <ArrowRight size={16} color={colors.white} />
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.dark },
  scroll: { flex: 1 },
  background: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  orb: {
    position: 'absolute',
    borderRadius: 999,
    backgroundColor: 'rgba(240,90,40,0.16)',
  },
  orbOne: { width: 260, height: 260, top: -80, right: -100 },
  orbTwo: { width: 180, height: 180, top: 280, left: -90, backgroundColor: 'rgba(14,159,118,0.10)' },
  content: { flexGrow: 1, paddingHorizontal: 22 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  logo: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: { fontFamily: font.bold, fontSize: 15, color: colors.white, letterSpacing: -0.2 },
  brandTag: { fontFamily: font.semibold, fontSize: 9, color: colors.primary, letterSpacing: 2.2, marginTop: 1 },
  hero: { marginTop: 34 },
  heroBadge: { backgroundColor: 'rgba(255,255,255,0.08)', marginBottom: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)' },
  headline: { fontFamily: font.extraBold, fontSize: 43, lineHeight: 47, letterSpacing: -1.8, color: colors.white },
  headlineAccent: { color: colors.primary },
  subhead: {
    fontFamily: font.regular,
    fontSize: 14,
    lineHeight: 22,
    color: 'rgba(255,255,255,0.62)',
    marginTop: 16,
    maxWidth: 330,
  },
  previewWrap: { marginTop: 24, flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  imageStack: { width: 132, height: 156 },
  previewImage: {
    position: 'absolute',
    left: 0,
    bottom: 0,
    width: 112,
    height: 148,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: colors.darkSoft,
  },
  artBack: { overflow: 'hidden' },
  previewBack: { left: 26, bottom: 10, width: 98, height: 130, transform: [{ rotate: '7deg' }], opacity: 0.65 },
  livePill: {
    position: 'absolute',
    left: 6,
    bottom: 8,
    maxWidth: 108,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(16,14,12,0.72)',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 99,
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.success },
  liveText: { fontFamily: font.semibold, fontSize: 9.5, color: colors.white },
  earningCard: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: radius.lg,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    ...shadow,
  },
  earningIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(14,159,118,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  earningLabel: { fontFamily: font.medium, fontSize: 10.5, color: 'rgba(255,255,255,0.55)' },
  earningValue: { fontFamily: font.bold, fontSize: 17, color: colors.white, marginTop: 1 },
  socialRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 26,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
  },
  socialItem: { flex: 1 },
  socialValue: { fontFamily: font.bold, fontSize: 15.5, color: colors.white },
  socialLabel: { fontFamily: font.medium, fontSize: 9.5, color: 'rgba(255,255,255,0.45)', marginTop: 2 },
  separator: { width: 1, height: 28, backgroundColor: 'rgba(255,255,255,0.09)' },
  loginLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 13,
  },
  loginText: { fontFamily: font.semibold, fontSize: 13.5, color: colors.white },
});
