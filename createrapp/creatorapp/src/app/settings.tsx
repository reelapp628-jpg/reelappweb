/**
 * Settings screen: push preferences, theme, language, password and account deletion.
 */
import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Bell, Globe2, Moon, Sun, Tag } from 'lucide-react-native';
import {
  AppHeader,
  AppText,
  Card,
  Divider,
  ErrorState,
  LoadingState,
  Page,
  Toggle,
} from '@/components/ui';
import { colors, font, radius } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { useFocusQuery } from '@/hooks/useFocusQuery';
import { api, ApiError } from '@/services/api';
import type { Settings } from '@/constants/types';

const LANGUAGES = ['English', 'Hindi', 'Hinglish'];
const THEMES: { value: Settings['theme']; label: string; icon: React.ReactNode }[] = [
  { value: 'light', label: 'Light', icon: <Sun size={15} color={colors.primaryDark} /> },
  { value: 'system', label: 'System', icon: <Moon size={15} color={colors.primaryDark} /> },
];

export default function SettingsScreen() {
  const router = useRouter();
  const { toast } = useApp();
  const { user } = useAuth();
  const query = useFocusQuery<Settings>(
    useCallback(
      () => api.get<{ settings: Settings }>('/settings').then((response) => response.data.settings),
      [],
    ),
  );
  const [saving, setSaving] = useState(false);

  const settings = query.data;

  const update = async (patch: Partial<Settings>) => {
    if (!settings || saving) return;
    const next = { ...settings, ...patch };
    query.setData(next);
    setSaving(true);
    try {
      await api.patch('/settings', patch);
    } catch (error) {
      query.setData(settings);
      toast(error instanceof ApiError ? error.message : 'Could not save this preference.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Page header={<AppHeader title="Settings" onBack={() => router.back()} />}>
      {query.loading && !settings ? (
        <LoadingState label="Loading preferences…" />
      ) : query.error && !settings ? (
        <ErrorState message={query.error} onRetry={query.reload} />
      ) : settings ? (
        <>
          <AppText style={styles.sectionLabel}>NOTIFICATIONS</AppText>
          <Card padded={false}>
            <SettingRow
              icon={<Bell size={17} color={colors.primaryDark} />}
              title="Booking requests"
              subtitle="New requests, acceptances and reminders"
              value={settings.pushBooking}
              onChange={(value) => update({ pushBooking: value })}
            />
            <SettingRow
              icon={<Tag size={17} color={colors.primaryDark} />}
              title="Tips & offers"
              subtitle="Growth tips, campaigns and bonus payouts"
              value={settings.offers}
              onChange={(value) => update({ offers: value })}
              last
            />
          </Card>

          <AppText style={styles.sectionLabel}>APPEARANCE</AppText>
          <Card>
            <AppText variant="label" style={{ fontFamily: font.bold }}>
              App theme
            </AppText>
            <AppText variant="tiny" style={{ marginTop: 2, marginBottom: 12 }}>
              CreatorBook Studio is optimised for a bright studio view.
            </AppText>
            <View style={styles.chips}>
              {THEMES.map((theme) => {
                const active = settings.theme === theme.value;
                return (
                  <Pressable
                    key={theme.value}
                    onPress={() => update({ theme: theme.value })}
                    style={[styles.chip, active && styles.chipActive]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    {theme.icon}
                    <AppText
                      variant="label"
                      color={active ? colors.primaryDark : colors.inkSoft}
                      style={{ fontFamily: active ? font.bold : font.medium }}
                    >
                      {theme.label}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </Card>

          <AppText style={styles.sectionLabel}>LANGUAGE</AppText>
          <Card>
            <View style={styles.languageHeader}>
              <View style={styles.languageIcon}>
                <Globe2 size={17} color={colors.primaryDark} />
              </View>
              <View style={{ flex: 1 }}>
                <AppText variant="label" style={{ fontFamily: font.bold }}>
                  App language
                </AppText>
                <AppText variant="tiny" style={{ marginTop: 2 }}>
                  Changes apply to notifications and support replies.
                </AppText>
              </View>
            </View>
            <Divider style={{ marginVertical: 12 }} />
            <View style={styles.chips}>
              {LANGUAGES.map((language) => {
                const active = settings.language === language;
                return (
                  <Pressable
                    key={language}
                    onPress={() => update({ language })}
                    style={[styles.chip, active && styles.chipActive]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <AppText
                      variant="label"
                      color={active ? colors.primaryDark : colors.inkSoft}
                      style={{ fontFamily: active ? font.bold : font.medium }}
                    >
                      {language}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </Card>

          <AppText style={styles.sectionLabel}>ACCOUNT</AppText>
          <Card>
            <View style={styles.accountRow}>
              <AppText variant="caption" color={colors.muted}>Email</AppText>
              <AppText variant="label" numberOfLines={1} style={{ flex: 1, textAlign: 'right' }}>
                {user?.email}
              </AppText>
            </View>
            <Divider style={{ marginVertical: 10 }} />
            <View style={styles.accountRow}>
              <AppText variant="caption" color={colors.muted}>Account type</AppText>
              <AppText variant="label">Creator studio</AppText>
            </View>
            <Divider style={{ marginVertical: 10 }} />
            <View style={styles.accountRow}>
              <AppText variant="caption" color={colors.muted}>Creator ID</AppText>
              <AppText variant="label">{user?.influencerId || '—'}</AppText>
            </View>
          </Card>

          <Pressable
            onPress={() => router.push('/change-password')}
            style={({ pressed }) => [styles.linkRow, pressed && { opacity: 0.7 }]}
            accessibilityRole="button"
          >
            <AppText variant="label" color={colors.primaryDark}>
              Change password
            </AppText>
          </Pressable>
        </>
      ) : null}
    </Page>
  );
}

function SettingRow({
  icon,
  title,
  subtitle,
  value,
  onChange,
  last,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  value: boolean;
  onChange: (value: boolean) => void;
  last?: boolean;
}) {
  return (
    <View style={[styles.row, !last && styles.rowDivider]}>
      <View style={styles.rowIcon}>{icon}</View>
      <View style={{ flex: 1 }}>
        <AppText variant="label" style={{ fontFamily: font.semibold }}>
          {title}
        </AppText>
        <AppText variant="tiny" style={{ marginTop: 2, lineHeight: 16 }}>
          {subtitle}
        </AppText>
      </View>
      <Toggle value={value} onChange={onChange} label={title} />
    </View>
  );
}

const styles = StyleSheet.create({
  sectionLabel: {
    fontFamily: font.bold,
    fontSize: 10.5,
    letterSpacing: 1.6,
    color: colors.muted,
    marginTop: 24,
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    padding: 14,
  },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: colors.surfaceWarm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surfaceWarm,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  chipActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  languageHeader: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  languageIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  linkRow: {
    alignItems: 'center',
    paddingVertical: 16,
    marginTop: 6,
  },
});
