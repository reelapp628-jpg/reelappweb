/**
 * Settings screen: preferences, password and account options.
 */
import React, { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  ChevronRight,
  CircleHelp,
  Globe2,
  Lock,
  LogOut,
  Mail,
  MapPin,
  MessageSquare,
  Monitor,
  Moon,
  Sun,
  Trash2,
  UserRound,
} from 'lucide-react-native';
import {
  AppHeader,
  BottomSheet,
  Button,
  Divider,
  Input,
  MenuRow,
  Screen,
  ToggleRow,
} from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { ApiError } from '@/services/api';
import { colors, font, radius } from '@/constants/theme';

type ThemeMode = 'light' | 'system' | 'dark';

export default function SettingsScreen() {
  const router = useRouter();
  const { user, showToast, settings, updateSettings, logout, deleteAccount, getSupportContent } = useApp();
  const [pushEnabled, setPushEnabled] = useState(settings.pushBooking && settings.pushMessages);
  const [offersEnabled, setOffersEnabled] = useState(settings.offers);
  const [bookingUpdates, setBookingUpdates] = useState(settings.pushBooking);
  const [theme, setTheme] = useState<ThemeMode>(settings.theme);
  const [language, setLanguage] = useState(settings.language);
  const [supportEmail, setSupportEmail] = useState('');
  const [logoutVisible, setLogoutVisible] = useState(false);
  const [deleteVisible, setDeleteVisible] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [languageVisible, setLanguageVisible] = useState(false);

  useEffect(() => {
    let active = true;
    getSupportContent()
      .then((content) => {
        if (active && content?.supportEmail) setSupportEmail(content.supportEmail);
      })
      .catch(() => {
        // Contact row simply stays disabled if support details cannot be loaded.
      });
    return () => {
      active = false;
    };
  }, [getSupportContent]);

  const contactSupport = async () => {
    if (!supportEmail) {
      showToast('Unable to load support email. Please try again.');
      return;
    }
    try {
      await Linking.openURL(`mailto:${supportEmail}`);
    } catch {
      showToast('Email is unavailable on this device');
    }
  };

  const confirmDelete = async () => {
    if (!deletePassword) {
      setDeleteError('Enter your password to confirm.');
      return;
    }
    setDeleting(true);
    setDeleteError('');
    try {
      await deleteAccount(deletePassword);
      setDeleteVisible(false);
      setDeletePassword('');
      showToast('Your account has been deleted');
      router.replace('/welcome');
    } catch (error) {
      if (error instanceof ApiError && error.fields.password) {
        setDeleteError(error.fields.password);
      } else {
        setDeleteError(error instanceof Error ? error.message : 'Could not delete your account.');
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <Screen contentStyle={{ paddingBottom: 28 }}>
        <AppHeader title="Settings" onBack={() => (router.canGoBack() ? router.back() : router.replace('/home'))} />

        <Pressable onPress={() => router.push('/edit-profile')} style={styles.accountCard}>
          <View style={styles.accountIcon}><UserRound size={19} color={colors.primary} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.accountName}>{user.name}</Text>
            <Text style={styles.accountMeta}>{user.businessName} · {user.email}</Text>
          </View>
          <ChevronRight size={17} color={colors.mutedLight} />
        </Pressable>

        <Text style={styles.groupLabel}>ACCOUNT</Text>
        <View style={styles.card}>
          <MenuRow
            icon={<UserRound size={17} color={colors.primary} />}
            title="Edit profile"
            subtitle="Name, business details and bio"
            onPress={() => router.push('/edit-profile')}
          />
          <Divider />
          <MenuRow
            icon={<MapPin size={17} color={colors.success} />}
            title="Location & city"
            value={user.city}
            onPress={() => router.push('/location')}
          />
          <Divider />
          <MenuRow
            icon={<Lock size={17} color={colors.warning} />}
            title="Change password"
            subtitle="Update your account password"
            onPress={() => router.push('/change-password')}
          />
          <Divider />
          <MenuRow
            icon={<Globe2 size={17} color={colors.purple} />}
            title="App language"
            value={language}
            onPress={() => setLanguageVisible(true)}
          />
        </View>


        <Text style={styles.groupLabel}>NOTIFICATIONS</Text>
        <View style={styles.card}>
          <ToggleRow
            title="Push notifications"
            description="Booking updates, creator replies and reminders"
            value={pushEnabled}
            onValueChange={(value) => {
              setPushEnabled(value);
              void updateSettings({ pushBooking: value, pushMessages: value }).catch((error) => showToast(error.message));
              showToast(value ? 'Push notifications enabled' : 'Push notifications disabled');
            }}
          />
          <Divider />
          <ToggleRow
            title="Offers & recommendations"
            description="New creators, seasonal deals and tips"
            value={offersEnabled}
            onValueChange={(value) => {
              setOffersEnabled(value);
              void updateSettings({ offers: value }).catch((error) => showToast(error.message));
            }}
          />
          <Divider />
          <ToggleRow
            title="Booking reminders"
            description="A reminder 24 hours before each shoot"
            value={bookingUpdates}
            onValueChange={(value) => {
              setBookingUpdates(value);
              void updateSettings({ pushBooking: value }).catch((error) => showToast(error.message));
            }}
          />
        </View>

        <Text style={styles.groupLabel}>APPEARANCE</Text>
        <View style={styles.card}>
          <Text style={styles.themeTitle}>Theme</Text>
          <Text style={styles.themeSubtitle}>Choose how CreatorBook looks to you.</Text>
          <View style={styles.themeRow}>
            {([
              { id: 'light', label: 'Light', icon: Sun },
              { id: 'system', label: 'System', icon: Monitor },
              { id: 'dark', label: 'Dark', icon: Moon },
            ] as const).map((item) => {
              const Icon = item.icon;
              const active = theme === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => {
                    setTheme(item.id);
                    void updateSettings({ theme: item.id }).catch((error) => showToast(error.message));
                    showToast(`${item.label} theme selected`);
                  }}
                  style={[styles.themeOption, active && styles.themeOptionActive]}
                >
                  <View style={[styles.themeIcon, active && { backgroundColor: colors.primarySoft }]}>
                    <Icon size={17} color={active ? colors.primary : colors.muted} />
                  </View>
                  <Text style={[styles.themeLabel, active && { color: colors.primary }]}>{item.label}</Text>
                  {active ? <View style={styles.themeDot} /> : null}
                </Pressable>
              );
            })}
          </View>
        </View>

        <Text style={styles.groupLabel}>SUPPORT</Text>
        <View style={styles.card}>
          <MenuRow
            icon={<CircleHelp size={17} color={colors.purple} />}
            title="Help & Support"
            onPress={() => router.push('/help')}
          />
          <Divider />
          <MenuRow
            icon={<Mail size={17} color={colors.primary} />}
            title="Contact us"
            subtitle={supportEmail || 'Loading support email…'}
            onPress={() => void contactSupport()}
          />
        </View>

        <View style={styles.dangerZone}>
          <Text style={styles.dangerTitle}>DANGER ZONE</Text>
          <Pressable
            onPress={() => {
              setDeletePassword('');
              setDeleteError('');
              setDeleteVisible(true);
            }}
            style={styles.dangerRow}
          >
            <View style={styles.dangerIcon}><Trash2 size={17} color={colors.danger} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.dangerRowTitle}>Delete account</Text>
              <Text style={styles.dangerRowText}>Permanently remove your data and bookings</Text>
            </View>
            <ChevronRight size={16} color={colors.danger} />
          </Pressable>
        </View>

        <Pressable onPress={() => setLogoutVisible(true)} style={styles.logoutButton}>
          <LogOut size={16} color={colors.danger} />
          <Text style={styles.logoutText}>Log out</Text>
        </Pressable>

        <View style={styles.footer}>
          <Text style={styles.footerApp}>CreatorBook v1.0.0</Text>
          <Text style={styles.footerText}>Made with care for local businesses in India</Text>
          {supportEmail ? (
            <View style={styles.footerRow}>
              <View style={styles.footerBadge}><MessageSquare size={10} color={colors.muted} /><Text style={styles.footerBadgeText}>{supportEmail}</Text></View>
            </View>
          ) : null}
        </View>
      </Screen>

      <BottomSheet
        visible={languageVisible}
        onClose={() => setLanguageVisible(false)}
        title="App language"
        subtitle="More Indian languages are coming soon."
      >
        {['English', 'हिंदी (Hindi)', 'मराठी (Marathi)'].map((item) => {
          const disabled = item !== 'English';
          const active = language === item;
          return (
            <Pressable
              key={item}
              disabled={disabled}
              onPress={() => {
                setLanguage(item);
                void updateSettings({ language: item }).catch((error) => showToast(error.message));
                setLanguageVisible(false);
                showToast('Language updated');
              }}
              style={[styles.languageRow, active && { backgroundColor: colors.primarySoft }, disabled && { opacity: 0.5 }]}
            >
              <Text style={[styles.languageText, active && { color: colors.primary, fontFamily: font.bold }]}>{item}</Text>
              {disabled ? <Text style={styles.languageSoon}>Coming soon</Text> : active ? <View style={styles.themeDot} /> : null}
            </Pressable>
          );
        })}
      </BottomSheet>

      <BottomSheet
        visible={logoutVisible}
        onClose={() => setLogoutVisible(false)}
        title="Log out of CreatorBook?"
        subtitle="Your bookings and conversations stay saved in your account."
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
          <View style={styles.logoutSummaryIcon}><LogOut size={19} color={colors.danger} /></View>
          <Text style={styles.logoutSummaryText}>
            You can sign back in anytime with {user.email}. Nothing will be deleted.
          </Text>
        </View>
      </BottomSheet>

      <BottomSheet
        visible={deleteVisible}
        onClose={() => {
          if (deleting) return;
          setDeleteVisible(false);
        }}
        title="Delete your account?"
        subtitle="This action is permanent and can’t be undone."
        footer={
          <View style={styles.sheetFooter}>
            <Button
              label="Keep account"
              variant="outline"
              onPress={() => setDeleteVisible(false)}
              disabled={deleting}
              style={{ flex: 1 }}
            />
            <Button
              label="Delete forever"
              variant="danger"
              onPress={() => void confirmDelete()}
              loading={deleting}
              style={{ flex: 1 }}
            />
          </View>
        }
      >
        <View style={styles.deleteWarning}>
          <Trash2 size={17} color={colors.danger} />
          <Text style={styles.deleteWarningText}>
            Deleting your account removes your bookings, messages, favourites and wallet balance. This cannot be reversed.
          </Text>
        </View>
        <View style={{ marginTop: 14 }}>
          <Input
            label="Confirm your password"
            placeholder="Enter your password"
            value={deletePassword}
            onChangeText={(text) => {
              setDeletePassword(text);
              setDeleteError('');
            }}
            secure
            autoCapitalize="none"
            autoComplete="password"
            error={deleteError}
          />
        </View>
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  accountCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, marginTop: 8, borderRadius: radius.md, backgroundColor: colors.primarySoft },
  accountIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  accountName: { fontFamily: font.bold, fontSize: 12.5, color: colors.ink },
  accountMeta: { fontFamily: font.regular, fontSize: 8.8, color: colors.muted, marginTop: 2 },
  groupLabel: { fontFamily: font.bold, fontSize: 8.5, color: colors.muted, letterSpacing: 1.2, marginTop: 23, marginBottom: 8 },
  card: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.lineSoft, borderRadius: radius.lg, paddingHorizontal: 13 },
  themeTitle: { fontFamily: font.bold, fontSize: 12.5, color: colors.ink, marginTop: 13 },
  themeSubtitle: { fontFamily: font.regular, fontSize: 9.5, color: colors.muted, marginTop: 2 },
  themeRow: { flexDirection: 'row', gap: 7, marginTop: 11, marginBottom: 13 },
  themeOption: { flex: 1, alignItems: 'center', gap: 5, paddingVertical: 10, borderRadius: radius.sm, borderWidth: 1.2, borderColor: colors.line, backgroundColor: colors.white },
  themeOptionActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  themeIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  themeLabel: { fontFamily: font.semibold, fontSize: 9, color: colors.inkSoft },
  themeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.primary },
  dangerZone: { marginTop: 23, padding: 13, borderRadius: radius.lg, borderWidth: 1, borderColor: '#FECACA', backgroundColor: colors.dangerSoft },
  dangerTitle: { fontFamily: font.bold, fontSize: 8, color: colors.danger, letterSpacing: 1.2, marginBottom: 7 },
  dangerRow: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 4 },
  dangerIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  dangerRowTitle: { fontFamily: font.semibold, fontSize: 11, color: colors.danger },
  dangerRowText: { fontFamily: font.regular, fontSize: 8.5, color: colors.danger, opacity: 0.75, marginTop: 2 },
  logoutButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 13, marginTop: 14, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line },
  logoutText: { fontFamily: font.bold, fontSize: 10.5, color: colors.danger },
  footer: { alignItems: 'center', marginTop: 22, gap: 4 },
  footerApp: { fontFamily: font.bold, fontSize: 9.5, color: colors.muted },
  footerText: { fontFamily: font.regular, fontSize: 8, color: colors.mutedLight },
  footerRow: { marginTop: 6 },
  footerBadge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  footerBadgeText: { fontFamily: font.medium, fontSize: 8, color: colors.mutedLight },
  sheetFooter: { flexDirection: 'row', gap: 9 },
  languageRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 13, paddingHorizontal: 11, borderRadius: radius.sm, marginBottom: 3 },
  languageText: { fontFamily: font.medium, fontSize: 12.5, color: colors.inkSoft },
  languageSoon: { fontFamily: font.medium, fontSize: 8.5, color: colors.mutedLight },
  logoutSummary: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: radius.md, backgroundColor: colors.surface },
  logoutSummaryIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  logoutSummaryText: { flex: 1, fontFamily: font.regular, fontSize: 10, lineHeight: 15, color: colors.muted },
  deleteWarning: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, padding: 12, borderRadius: radius.md, backgroundColor: colors.dangerSoft },
  deleteWarningText: { flex: 1, fontFamily: font.regular, fontSize: 10, lineHeight: 15, color: colors.danger },
});
