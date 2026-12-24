/**
 * Profile tab: public creator profile preview, portfolio shortcut, availability and account menu.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import {
  BadgeCheck,
  Bell,
  Briefcase,
  Eye,
  HelpCircle,
  Images,
  KeyRound,
  LogOut,
  MapPin,
  Pencil,
  Settings,
  Star,
  Timer,
  Users,
  Wallet,
  Zap,
} from 'lucide-react-native';
import {
  AppHeader,
  AppText,
  Badge,
  Button,
  Card,
  IconButton,
  LoadingState,
  MenuRow,
  Page,
  Row,
  Sheet,
  Toggle,
} from '@/components/ui';
import { colors, font, radius, shadowSoft } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { useFocusQuery } from '@/hooks/useFocusQuery';
import { api, ApiError } from '@/services/api';
import type { AuthUser, Category, CreatorProfile } from '@/constants/types';
import { formatMoney } from '@/utils/format';

export default function ProfileScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { user, profile: cachedProfile, logout, updateProfile } = useAuth();
  const { toast } = useApp();
  const [categories, setCategories] = useState<Record<string, string>>({});
  const [showLogout, setShowLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [savingAvailability, setSavingAvailability] = useState(false);

  const query = useFocusQuery<{ profile: CreatorProfile; user: AuthUser }>(
    useCallback(
      () => api.get<{ profile: CreatorProfile; user: AuthUser }>('/creator/profile').then((r) => r.data),
      [],
    ),
  );

  useEffect(() => {
    let active = true;
    api
      .public<Category[]>('/categories')
      .then((response) => {
        if (!active) return;
        const map: Record<string, string> = {};
        for (const category of response.data) map[category.id] = category.shortName;
        setCategories(map);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const profile = query.data?.profile || cachedProfile;
  const coverHeight = Math.min(340, Math.max(220, width * 0.5));
  const avatarSize = Math.min(148, Math.max(124, width * 0.32));

  if (!profile) {
    return (
      <Page header={<AppHeader title="Profile" />}>
        <LoadingState label="Loading your profile…" />
      </Page>
    );
  }

  const toggleAvailability = async () => {
    const next = !profile.online;
    setSavingAvailability(true);
    const optimistic = { ...profile, online: next };
    query.setData({ profile: optimistic, user: query.data?.user || user! });
    updateProfile(optimistic);
    try {
      await api.patch('/creator/availability', { online: next });
      toast(next ? 'You are accepting new requests.' : 'Requests paused.', 'success');
    } catch (error) {
      query.setData({ profile, user: query.data?.user || user! });
      updateProfile(profile);
      toast(error instanceof ApiError ? error.message : 'Could not update availability.', 'error');
    } finally {
      setSavingAvailability(false);
    }
  };

  const doLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      router.replace('/welcome');
    } finally {
      setLoggingOut(false);
      setShowLogout(false);
    }
  };

  return (
    <Page
      header={
        <AppHeader
          title="Profile"
          subtitle="Your creator studio"
          right={
            <IconButton
              icon={<Settings size={18} color={colors.ink} />}
              label="Settings"
              onPress={() => router.push('/settings')}
            />
          }
        />
      }
      refreshing={query.refreshing}
      onRefresh={query.refetch}
    >
      <View style={styles.hero}>
        <View style={[styles.coverWrap, { height: coverHeight }]}>
          {profile.cover ? (
            <Image source={{ uri: profile.cover }} style={styles.cover} contentFit="cover" transition={200} />
          ) : (
            <View style={[styles.cover, { backgroundColor: colors.dark }]} />
          )}
          <View style={styles.coverShade} />
        </View>
        <View
          style={[
            styles.avatarWrap,
            {
              width: avatarSize + 8,
              height: avatarSize + 8,
              borderRadius: (avatarSize + 8) / 2,
              marginTop: -(avatarSize / 2 + 4),
            },
          ]}
        >
          {profile.image ? (
            <Image
              source={{ uri: profile.image }}
              style={[styles.avatar, { width: avatarSize, height: avatarSize, borderRadius: avatarSize / 2 }]}
              contentFit="cover"
              transition={200}
            />
          ) : (
            <View
              style={[
                styles.avatar,
                {
                  width: avatarSize,
                  height: avatarSize,
                  borderRadius: avatarSize / 2,
                  backgroundColor: colors.primarySoft,
                },
              ]}
            />
          )}
          <View style={[styles.onlineDot, { backgroundColor: profile.online ? colors.success : colors.warning }]} />
        </View>
      </View>

      <View style={styles.identity}>
        <Row gap={6} align="center">
          <AppText variant="h2" numberOfLines={1} style={{ flexShrink: 1 }}>
            {profile.name}
          </AppText>
          {profile.verified ? <BadgeCheck size={19} color={colors.primary} /> : null}
        </Row>
        <AppText variant="bodyMedium" color={colors.primaryDark} style={{ marginTop: 2 }}>
          {profile.handle}
        </AppText>
        <Row gap={12} style={{ marginTop: 8 }} align="center">
          <Row gap={4}>
            <Star size={13} color={colors.gold} fill={colors.gold} />
            <AppText variant="caption" color={colors.inkSoft}>
              {profile.rating ? profile.rating.toFixed(1) : 'New'} ({profile.reviews})
            </AppText>
          </Row>
          <Row gap={4}>
            <MapPin size={13} color={colors.muted} />
            <AppText variant="caption">{[profile.city, profile.state].filter(Boolean).join(', ')}</AppText>
          </Row>
        </Row>
      </View>

      {!profile.active ? (
        <View style={styles.pendingCard}>
          <Eye size={16} color={colors.warning} />
          <View style={{ flex: 1 }}>
            <AppText variant="label" style={{ fontFamily: font.bold }}>
              Profile not active yet
            </AppText>
            <AppText variant="tiny" style={{ marginTop: 2, lineHeight: 16 }}>
              Please wait up to 24 hours. Our backend team is verifying your profile.
            </AppText>
          </View>
        </View>
      ) : null}

      <Pressable
        onPress={toggleAvailability}
        disabled={savingAvailability}
        accessibilityRole="switch"
        accessibilityState={{ checked: profile.online }}
        style={({ pressed }) => [styles.availability, pressed && { opacity: 0.8 }]}
      >
        <View style={[styles.availabilityIcon, { backgroundColor: profile.online ? colors.successSoft : colors.warningSoft }]}>
          <Zap size={16} color={profile.online ? colors.success : colors.warning} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="label" style={{ fontFamily: font.bold }}>
            {profile.online ? 'Available for bookings' : 'Not accepting requests'}
          </AppText>
          <AppText variant="tiny" style={{ marginTop: 2 }}>
            {profile.online ? 'Brands can send you new shoot requests.' : 'Paused — your profile is hidden from customers.'}
          </AppText>
        </View>
        <Toggle
          value={profile.online}
          onChange={toggleAvailability}
          activeColor={colors.success}
          label="Available for bookings"
        />
      </Pressable>

      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <Briefcase size={16} color={colors.primaryDark} />
          <AppText variant="h3" style={{ marginTop: 4 }}>
            {profile.completedProjects}
          </AppText>
          <AppText variant="tiny">Projects</AppText>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.stat}>
          <Users size={16} color={colors.primaryDark} />
          <AppText variant="h3" style={{ marginTop: 4 }}>
            {profile.followers}
          </AppText>
          <AppText variant="tiny">Followers</AppText>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.stat}>
          <Eye size={16} color={colors.primaryDark} />
          <AppText variant="h3" style={{ marginTop: 4 }}>
            {profile.avgViews}
          </AppText>
          <AppText variant="tiny">Avg. views</AppText>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.stat}>
          <Timer size={16} color={colors.primaryDark} />
          <AppText variant="h3" style={{ marginTop: 4, fontSize: 13 }}>
            {profile.responseTime || '2 hrs'}
          </AppText>
          <AppText variant="tiny">Replies in</AppText>
        </View>
      </View>

      <Card style={styles.priceCard}>
        <View style={styles.priceIcon}>
          <Wallet size={18} color={colors.success} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="tiny">STARTING PRICE</AppText>
          <AppText variant="h2" style={{ marginTop: 1 }}>
            {formatMoney(profile.price)}
            <AppText variant="caption" color={colors.muted}> / reel</AppText>
          </AppText>
        </View>
        <Pressable
          onPress={() => router.push('/edit-profile')}
          style={({ pressed }) => [styles.editPill, pressed && { opacity: 0.7 }]}
        >
          <Pencil size={13} color={colors.primaryDark} />
          <AppText variant="tiny" color={colors.primaryDark} style={{ fontFamily: font.bold }}>
            Edit
          </AppText>
        </Pressable>
      </Card>

      {profile.categoryIds.length ? (
        <View style={styles.chips}>
          {profile.categoryIds.map((id) => (
            <Badge key={id} label={categories[id] || id} tone="primary" />
          ))}
        </View>
      ) : null}

      {profile.about ? (
        <View style={styles.about}>
          <AppText variant="body" color={colors.body} style={{ lineHeight: 21 }}>
            {profile.about}
          </AppText>
        </View>
      ) : null}

      <Card padded={false} style={{ marginTop: 18 }}>
        <MenuRow
          icon={<Pencil size={17} color={colors.primaryDark} />}
          title="Edit profile"
          subtitle="Name, bio, categories and pricing"
          onPress={() => router.push('/edit-profile')}
        />
        <MenuRow
          icon={<Images size={17} color={colors.primaryDark} />}
          title="Portfolio"
          subtitle={`${profile.portfolio.length} work samples`}
          onPress={() => router.push('/portfolio')}
        />
        <MenuRow
          icon={<Wallet size={17} color={colors.primaryDark} />}
          title="Payout & UPI"
          subtitle="Where your earnings are sent"
          onPress={() => router.push('/earnings')}
        />
        <MenuRow
          icon={<Bell size={17} color={colors.primaryDark} />}
          title="Notifications"
          subtitle="Requests, messages and payouts"
          onPress={() => router.push('/notifications')}
          last
        />
      </Card>

      <Card padded={false} style={{ marginTop: 12 }}>
        <MenuRow
          icon={<Settings size={17} color={colors.primaryDark} />}
          title="Settings"
          subtitle="Preferences and alerts"
          onPress={() => router.push('/settings')}
        />
        <MenuRow
          icon={<KeyRound size={17} color={colors.primaryDark} />}
          title="Change password"
          onPress={() => router.push('/change-password')}
        />
        <MenuRow
          icon={<HelpCircle size={17} color={colors.primaryDark} />}
          title="Help & support"
          subtitle="FAQs and creator support"
          onPress={() => router.push('/help')}
        />
        <MenuRow
          icon={<LogOut size={17} color={colors.danger} />}
          title="Log out"
          onPress={() => setShowLogout(true)}
          danger
          last
        />
      </Card>

      <AppText variant="tiny" style={{ textAlign: 'center', marginTop: 20, lineHeight: 16 }}>
        CreatorBook Studio · v1.0.0
      </AppText>

      <Sheet
        visible={showLogout}
        onClose={() => setShowLogout(false)}
        title="Log out?"
        footer={
          <View style={{ gap: 8 }}>
            <Button label="Log out" variant="danger" loading={loggingOut} onPress={doLogout} />
            <Button label="Stay signed in" variant="ghost" onPress={() => setShowLogout(false)} />
          </View>
        }
      >
        <AppText variant="body" color={colors.muted}>
          You will need your email and password to sign back into your studio.
        </AppText>
      </Sheet>
    </Page>
  );
}

const styles = StyleSheet.create({
  hero: { marginTop: 6 },
  coverWrap: { borderRadius: radius.xl, overflow: 'hidden' },
  cover: { width: '100%', height: '100%' },
  coverShade: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(23,19,15,0.24)',
  },
  avatarWrap: {
    alignSelf: 'flex-start',
    marginLeft: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: colors.surface,
    backgroundColor: colors.surface,
    zIndex: 2,
    ...shadowSoft,
  },
  avatar: { overflow: 'hidden' },
  onlineDot: {
    position: 'absolute',
    right: 6,
    bottom: 8,
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 3,
    borderColor: colors.surface,
  },
  identity: { marginTop: 10 },
  pendingCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: colors.warningSoft,
    borderWidth: 1,
    borderColor: colors.warning,
    borderRadius: radius.lg,
    padding: 12,
    marginTop: 14,
  },
  availability: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    padding: 13,
    marginTop: 16,
  },
  availabilityIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    paddingVertical: 14,
    marginTop: 12,
  },
  stat: { flex: 1, alignItems: 'center' },
  statDivider: { width: 1, height: 36, backgroundColor: colors.lineSoft },
  priceCard: { flexDirection: 'row', alignItems: 'center', gap: 11, marginTop: 12 },
  priceIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primarySoft,
    borderRadius: 99,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 12 },
  about: {
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    padding: 14,
    marginTop: 12,
  },
});
