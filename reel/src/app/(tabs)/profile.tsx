/**
 * Profile tab: business profile, favourites, settings and account menu.
 */
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { MarketplaceBannerArt } from '@/components/MarketplaceBannerArt';
import {
  Bell,
  BriefcaseBusiness,
  ChevronRight,
  CircleHelp,
  CreditCard,
  Heart,
  LogOut,
  MapPin,
  Pencil,
  Settings,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react-native';
import { Avatar, BottomSheet, Button, Divider, Logo, MenuRow, Screen } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { colors, font, radius, shadowSoft } from '@/constants/theme';
import { formatCurrency } from '@/utils/format';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, bookings, favorites, walletBalance, notifications, showToast, logout } = useApp();
  const [logoutVisible, setLogoutVisible] = useState(false);

  const unread = notifications.filter((item) => !item.read).length;
  const completed = bookings.filter((booking) => booking.status === 'completed').length;

  return (
    <>
      <Screen padded={false} contentStyle={{ paddingBottom: 28 }}>
        <View style={styles.topBar}>
          <Text style={styles.topTitle}>My Profile</Text>
          <Pressable onPress={() => router.push('/settings')} style={styles.settingsButton}>
            <Settings size={19} color={colors.ink} />
          </Pressable>
        </View>

        <LinearGradient
          colors={['#EFF6FF', '#DBEAFE'] as const}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.banner}
        >
          <View pointerEvents="none" style={styles.bannerArtwork}>
            <MarketplaceBannerArt variant="business" />
          </View>
          <View style={styles.bannerCircle} />
          <View style={styles.bannerCircleTwo} />
          <View style={styles.bannerTag}>
            <ShieldCheck size={11} color={colors.primary} />
            <Text style={styles.bannerTagText}>BUSINESS ACCOUNT</Text>
          </View>
          <Text style={styles.bannerName}>{user.businessName || 'Your business profile'}</Text>
          <View style={styles.bannerLocation}>
            <MapPin size={11} color={colors.primary} />
            <Text style={styles.bannerLocationText}>
              {user.city || 'Choose your city'}
            </Text>
          </View>
        </LinearGradient>

        <View style={styles.profileWrap}>
          <View style={styles.avatarWrap}>
            <Avatar source={user.avatar} size={91} ring />
            <Pressable onPress={() => router.push('/edit-profile')} style={styles.cameraButton}>
              <Pencil size={12} color={colors.white} />
            </Pressable>
          </View>
          <Text style={styles.name}>{user.name}</Text>
          <Text style={styles.email}>{user.email}</Text>
          <View style={styles.ownerPill}>
            <Sparkles size={11} color={colors.primary} />
            <Text style={styles.ownerText}>Business owner</Text>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{bookings.length}</Text>
              <Text style={styles.statLabel}>Bookings</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statValue}>{completed}</Text>
              <Text style={styles.statLabel}>Completed</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statValue}>{favorites.length}</Text>
              <Text style={styles.statLabel}>Saved creators</Text>
            </View>
          </View>

          <Pressable onPress={() => router.push('/edit-profile')} style={styles.editButton}>
            <Pencil size={14} color={colors.primary} />
            <Text style={styles.editButtonText}>Edit profile</Text>
          </Pressable>
        </View>

        {!user.businessName || !user.phone ? (
          <Pressable onPress={() => router.push('/edit-profile')} style={styles.profilePrompt}>
            <BriefcaseBusiness size={17} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.profilePromptTitle}>Finish your business profile</Text>
              <Text style={styles.profilePromptText}>
                Add your business name and phone so creators can prepare for bookings.
              </Text>
            </View>
            <ChevronRight size={17} color={colors.primary} />
          </Pressable>
        ) : null}

        <View style={styles.content}>
          <View style={styles.walletCard}>
            <View style={styles.walletTop}>
              <View style={styles.walletIcon}><Wallet size={18} color={colors.white} /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.walletLabel}>CreatorBook Wallet</Text>
                <Text style={styles.walletAmount}>{formatCurrency(walletBalance)}</Text>
              </View>
              <Pressable onPress={() => router.push('/wallet')} style={styles.walletButton}>
                <Text style={styles.walletButtonText}>View</Text>
                <ChevronRight size={12} color={colors.white} />
              </Pressable>
            </View>
            <View style={styles.walletFooter}>
              <CreditCard size={12} color="rgba(255,255,255,0.72)" />
              <Text style={styles.walletFooterText}>Use for bookings and brand collaborations</Text>
            </View>
          </View>

          <Text style={styles.groupLabel}>ACCOUNT</Text>
          <View style={styles.card}>
            <MenuRow
              icon={<BriefcaseBusiness size={18} color={colors.primary} />}
              title="My Bookings"
              subtitle={`${bookings.filter((item) => item.status === 'upcoming').length} upcoming campaign${bookings.filter((item) => item.status === 'upcoming').length === 1 ? '' : 's'}`}
              onPress={() => router.push('/bookings')}
            />
            <Divider />
            <MenuRow
              icon={<Wallet size={18} color={colors.success} />}
              title="My Wallet"
              value={formatCurrency(walletBalance)}
              onPress={() => router.push('/wallet')}
            />
            <Divider />
            <MenuRow
              icon={<Bell size={18} color={colors.warning} />}
              title="Notifications"
              subtitle={unread > 0 ? `${unread} unread update${unread === 1 ? '' : 's'}` : 'You’re all caught up'}
              onPress={() => router.push('/notifications')}
              right={
                <View style={styles.menuRight}>
                  {unread > 0 ? <View style={styles.unreadPill}><Text style={styles.unreadPillText}>{unread}</Text></View> : null}
                  <ChevronRight size={17} color={colors.mutedLight} />
                </View>
              }
            />
          </View>

          <Text style={styles.groupLabel}>SUPPORT & PREFERENCES</Text>
          <View style={styles.card}>
            <MenuRow
              icon={<CircleHelp size={18} color={colors.purple} />}
              title="Help & Support"
              subtitle="FAQs, contact and campaign help"
              onPress={() => router.push('/help')}
            />
            <Divider />
            <MenuRow
              icon={<Settings size={18} color={colors.inkSoft} />}
              title="Settings"
              subtitle="Notifications, privacy and legal"
              onPress={() => router.push('/settings')}
            />
            <Divider />
            <MenuRow
              icon={<Heart size={18} color={colors.danger} />}
              title="Saved creators"
              value={`${favorites.length}`}
              onPress={() => router.push('/explore')}
            />
          </View>

          <Pressable onPress={() => setLogoutVisible(true)} style={styles.logoutButton}>
            <LogOut size={16} color={colors.danger} />
            <Text style={styles.logoutText}>Log out</Text>
          </Pressable>

          <View style={styles.footer}>
            <Logo size={16} />
            <Text style={styles.footerVersion}>CreatorBook v1.0.0 · Made for local businesses</Text>
          </View>
        </View>
      </Screen>

      <BottomSheet
        visible={logoutVisible}
        onClose={() => setLogoutVisible(false)}
        title="Log out of CreatorBook?"
        subtitle="Your bookings and conversations stay saved on this device."
        footer={
          <View style={styles.sheetFooter}>
            <Button label="Stay signed in" variant="outline" onPress={() => setLogoutVisible(false)} style={{ flex: 1 }} />
            <Button
              label="Log out"
              variant="danger"
              onPress={() => {
                setLogoutVisible(false);
                void logout();
                showToast('You’ve been logged out');
                router.replace('/welcome');
              }}
              style={{ flex: 1 }}
            />
          </View>
        }
      >
        <View style={styles.logoutSummary}>
          <Avatar source={user.avatar} size={50} />
          <View style={{ flex: 1 }}>
            <Text style={styles.logoutName}>{user.name}</Text>
            <Text style={styles.logoutEmail}>{user.email}</Text>
          </View>
        </View>
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 14, paddingBottom: 12 },
  topTitle: { fontFamily: font.extraBold, fontSize: 22, color: colors.ink, letterSpacing: -0.6 },
  settingsButton: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  banner: { height: 120, marginHorizontal: 20, borderRadius: radius.lg, overflow: 'hidden', padding: 16 },
  bannerArtwork: { position: 'absolute', right: -26, top: 0, width: 172, height: 120, opacity: 0.75 },
  bannerCircle: { position: 'absolute', width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(255,255,255,0.4)', right: -38, top: -60 },
  bannerCircleTwo: { position: 'absolute', width: 90, height: 90, borderRadius: 45, borderWidth: 1, borderColor: 'rgba(37,99,235,0.16)', right: 18, bottom: -45 },
  bannerTag: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.7)', paddingHorizontal: 7, paddingVertical: 4, borderRadius: radius.full },
  bannerTagText: { fontFamily: font.bold, fontSize: 6.5, color: colors.primary, letterSpacing: 0.65 },
  bannerName: { fontFamily: font.extraBold, fontSize: 20, color: colors.primaryDeep, letterSpacing: -0.6, marginTop: 8 },
  bannerLocation: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  bannerLocationText: { fontFamily: font.medium, fontSize: 9, color: colors.primary },
  profileWrap: { alignItems: 'center', marginTop: -45, paddingHorizontal: 20 },
  profilePrompt: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 20, marginTop: 15, padding: 13, borderRadius: radius.md, borderWidth: 1, borderColor: colors.primarySoft, backgroundColor: colors.primarySoft },
  profilePromptTitle: { fontFamily: font.bold, fontSize: 11, color: colors.ink },
  profilePromptText: { fontFamily: font.regular, fontSize: 9.5, lineHeight: 14, color: colors.body, marginTop: 2 },
  avatarWrap: { position: 'relative' },
  cameraButton: { position: 'absolute', right: 0, bottom: 3, width: 28, height: 28, borderRadius: 14, backgroundColor: colors.primary, borderWidth: 2.5, borderColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: font.extraBold, fontSize: 22, color: colors.ink, letterSpacing: -0.6, marginTop: 9 },
  email: { fontFamily: font.medium, fontSize: 10.5, color: colors.muted, marginTop: 3 },
  ownerPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.primarySoft, paddingHorizontal: 9, paddingVertical: 4, borderRadius: radius.full, marginTop: 7 },
  ownerText: { fontFamily: font.bold, fontSize: 8, color: colors.primary },
  statsRow: { flexDirection: 'row', alignItems: 'center', marginTop: 17, width: '100%', paddingVertical: 13, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.lineSoft },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { fontFamily: font.extraBold, fontSize: 17, color: colors.ink },
  statLabel: { fontFamily: font.medium, fontSize: 8.5, color: colors.muted, marginTop: 2 },
  statDivider: { width: 1, height: 25, backgroundColor: colors.line },
  editButton: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 13, paddingHorizontal: 18, paddingVertical: 8, borderRadius: radius.full, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white },
  editButtonText: { fontFamily: font.bold, fontSize: 9.5, color: colors.primary },
  content: { paddingHorizontal: 20, marginTop: 19 },
  walletCard: { backgroundColor: colors.primaryDeep, borderRadius: radius.lg, padding: 13, overflow: 'hidden' },
  walletTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  walletIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  walletLabel: { fontFamily: font.medium, fontSize: 8.5, color: 'rgba(255,255,255,0.65)' },
  walletAmount: { fontFamily: font.extraBold, fontSize: 19, color: colors.white, letterSpacing: -0.4, marginTop: 2 },
  walletButton: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: 'rgba(255,255,255,0.13)', paddingHorizontal: 10, paddingVertical: 7, borderRadius: radius.full },
  walletButtonText: { fontFamily: font.bold, fontSize: 8.5, color: colors.white },
  walletFooter: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 11, paddingTop: 9, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)' },
  walletFooterText: { fontFamily: font.medium, fontSize: 8, color: 'rgba(255,255,255,0.6)' },
  groupLabel: { fontFamily: font.bold, fontSize: 8.5, color: colors.muted, letterSpacing: 1.1, marginTop: 21, marginBottom: 8 },
  card: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.lineSoft, borderRadius: radius.lg, paddingHorizontal: 13, ...shadowSoft },
  menuRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  unreadPill: { minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  unreadPillText: { fontFamily: font.bold, fontSize: 8, color: colors.white },
  logoutButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 13, marginTop: 18, borderRadius: radius.md, borderWidth: 1, borderColor: '#FECACA', backgroundColor: colors.dangerSoft },
  logoutText: { fontFamily: font.bold, fontSize: 10.5, color: colors.danger },
  footer: { alignItems: 'center', marginTop: 23, gap: 7 },
  footerVersion: { fontFamily: font.regular, fontSize: 8.5, color: colors.mutedLight },
  sheetFooter: { flexDirection: 'row', gap: 9 },
  logoutSummary: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, backgroundColor: colors.surface, borderRadius: radius.md },
  logoutName: { fontFamily: font.bold, fontSize: 12, color: colors.ink },
  logoutEmail: { fontFamily: font.regular, fontSize: 9.5, color: colors.muted, marginTop: 2 },
});
