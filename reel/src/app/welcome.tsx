/**
 * Onboarding/welcome screen.
 */
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { ArrowRight, Camera, Check } from 'lucide-react-native';
import { Button, Screen } from '@/components/ui';
import { colors, font, radius } from '@/constants/theme';
import { Influencer, PlatformStats } from '@/constants/types';
import { adaptInfluencer } from '@/services/adapters';
import { api } from '@/services/api';

export default function WelcomeScreen() {
  const router = useRouter();
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [creators, setCreators] = useState<Influencer[]>([]);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.public<PlatformStats>('/stats'),
      api.public<any[]>('/influencers?limit=3&sort=popular'),
    ])
      .then(([statsResponse, creatorsResponse]) => {
        if (!active) return;
        setStats(statsResponse.data);
        setCreators(creatorsResponse.data.map(adaptInfluencer));
      })
      .catch(() => {
        // The welcome screen still works without live stats.
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <Screen
      footer={
        <View style={styles.footerInner}>
          <Button
            label="Get Started"
            onPress={() => router.push('/signup')}
            iconRight={<ArrowRight size={18} color={colors.white} />}
          />
          <View style={styles.loginRow}>
            <Text style={styles.loginPrompt}>Already have an account?</Text>
            <Pressable onPress={() => router.push('/login')} hitSlop={8}>
              <Text style={styles.loginLink}>Login</Text>
            </Pressable>
          </View>
        </View>
      }
    >
      <View style={styles.header}>
        <View style={styles.logoRow}>
          <View style={styles.logoMark}>
            <Camera size={18} color={colors.white} strokeWidth={2.2} />
          </View>
          <Text style={styles.logoText}>
            Creator<Text style={{ color: colors.primary }}>Book</Text>
          </Text>
        </View>
        <Pressable onPress={() => router.push('/login')} style={styles.loginPill}>
          <Text style={styles.loginPillText}>Login</Text>
        </Pressable>
      </View>

      <View style={styles.titleBlock}>
        <View style={styles.eyebrow}>
          <View style={styles.eyebrowDot} />
          <Text style={styles.eyebrowText}>INDIA’S CREATOR MARKETPLACE</Text>
        </View>
        <Text style={styles.title}>
          Grow Your Business{'\n'}With <Text style={{ color: colors.primary }}>Top Creators</Text>
        </Text>
        <Text style={styles.subtitle}>
          Connect with the best influencers in your city and turn attention into customers.
        </Text>
      </View>

      <View style={styles.visual}>
        <Image
          source={require('../../assets/images/Creator Reel at Your Shop.png')}
          style={styles.heroImage}
          contentFit="contain"
          transition={250}
          accessibilityLabel="A creator filming a local shop reel that viewers can watch online"
        />
      </View>

      <View style={styles.benefits}>
        {['Find creators in your city', 'Book in minutes, not days', 'Grow with authentic content'].map(
          (item, index) => (
            <View style={styles.benefitRow} key={item}>
              <View style={styles.benefitCheck}>
                <Check size={11} color={colors.primary} strokeWidth={3} />
              </View>
              <Text style={styles.benefitText}>{item}</Text>
              {index === 0 ? <View style={styles.benefitTag}><Text style={styles.benefitTagText}>LOCAL</Text></View> : null}
            </View>
          ),
        )}
      </View>

      {stats && (stats.businesses > 0 || creators.length > 0) ? (
        <View style={styles.socialProof}>
          <Text style={styles.proofText}>
            {stats.businesses > 0 ? (
              <>
                Trusted by <Text style={{ fontFamily: font.bold, color: colors.ink }}>{stats.businesses}</Text> local{' '}
                {stats.businesses === 1 ? 'business' : 'businesses'}
              </>
            ) : (
              'Built for local businesses across India'
            )}
          </Text>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logoMark: {
    width: 31,
    height: 31,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: { fontFamily: font.extraBold, fontSize: 20, color: colors.ink, letterSpacing: -0.7 },
  loginPill: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
  },
  loginPillText: { fontFamily: font.bold, fontSize: 11.5, color: colors.primary },

  titleBlock: { marginTop: 30 },
  eyebrow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 },
  eyebrowDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.primary },
  eyebrowText: { fontFamily: font.bold, fontSize: 9.5, color: colors.primary, letterSpacing: 1.35 },
  title: {
    fontFamily: font.extraBold,
    fontSize: 33,
    lineHeight: 39,
    color: colors.ink,
    letterSpacing: -1.4,
  },
  subtitle: {
    fontFamily: font.regular,
    fontSize: 13.5,
    lineHeight: 21,
    color: colors.body,
    marginTop: 12,
    maxWidth: 335,
  },

  visual: {
    width: '100%',
    aspectRatio: 1230 / 1278,
    marginTop: 22,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: colors.white,
  },
  heroImage: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },

  benefits: { marginTop: 23, gap: 11 },
  benefitRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  benefitCheck: {
    width: 19,
    height: 19,
    borderRadius: 10,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  benefitText: { fontFamily: font.medium, fontSize: 12.5, color: colors.inkSoft },
  benefitTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: colors.successSoft,
    marginLeft: 1,
  },
  benefitTagText: { fontFamily: font.bold, fontSize: 7.5, color: colors.success, letterSpacing: 0.4 },

  socialProof: { flexDirection: 'row', alignItems: 'center', marginTop: 24 },
  proofText: { fontFamily: font.medium, fontSize: 10.5, color: colors.muted },

  footerInner: { width: '100%', maxWidth: 480, alignSelf: 'center' },
  loginRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, marginTop: 12 },
  loginPrompt: { fontFamily: font.regular, fontSize: 11.5, color: colors.muted },
  loginLink: { fontFamily: font.bold, fontSize: 11.5, color: colors.primary },
});
