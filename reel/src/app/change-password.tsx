/**
 * Change password screen for the logged-in business user.
 */
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { KeyRound, Lock, ShieldCheck } from 'lucide-react-native';
import { AppHeader, Button, Input, Screen } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { colors, font, radius } from '@/constants/theme';
import { api, ApiError } from '@/services/api';
import { PASSWORD_MIN, isValidPassword } from '@/utils/validation';

type FieldErrors = { current?: string; next?: string; confirm?: string };

export default function ChangePasswordScreen() {
  const router = useRouter();
  const { user, showToast } = useApp();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const clearField = (key: keyof FieldErrors) => {
    setFieldErrors((existing) => ({ ...existing, [key]: undefined }));
    setError('');
  };

  const submit = async () => {
    const nextErrors: FieldErrors = {};
    if (!current) nextErrors.current = 'Enter your current password.';
    if (!isValidPassword(next)) nextErrors.next = `New password must be ${PASSWORD_MIN}-${72} characters.`;
    if (!confirm) nextErrors.confirm = 'Re-enter your new password.';
    else if (next && next !== confirm) nextErrors.confirm = 'New password and confirmation do not match.';
    if (!nextErrors.next && next && next === current) nextErrors.next = 'Choose a password different from your current one.';
    setFieldErrors(nextErrors);
    setError('');
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      await api.post('/auth/change-password', {
        currentPassword: current,
        newPassword: next,
      });
      showToast('Password updated successfully');
      router.back();
    } catch (caught) {
      if (caught instanceof ApiError && Object.keys(caught.fields).length > 0) {
        setFieldErrors({
          current: caught.fields.currentPassword || undefined,
          next: caught.fields.newPassword || undefined,
        });
      } else {
        setError(caught instanceof ApiError ? caught.message : 'Could not update your password.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen contentStyle={{ paddingBottom: 28 }}>
      <AppHeader title="Change password" onBack={() => (router.canGoBack() ? router.back() : router.replace('/home'))} />

      <View style={styles.hero}>
        <View style={styles.heroIcon}>
          <KeyRound size={20} color={colors.white} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.heroTitle}>Keep your account secure</Text>
          <Text style={styles.heroText}>Use at least {PASSWORD_MIN} characters with a mix of letters and numbers.</Text>
        </View>
      </View>

      {error ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <View style={styles.card}>
        <Input
          label="Current password"
          value={current}
          onChangeText={(value) => {
            setCurrent(value);
            clearField('current');
          }}
          placeholder="Enter current password"
          secure
          autoCapitalize="none"
          icon={<Lock size={17} color={colors.muted} />}
          error={fieldErrors.current}
        />
        <Input
          label="New password"
          value={next}
          onChangeText={(value) => {
            setNext(value);
            clearField('next');
          }}
          placeholder={`At least ${PASSWORD_MIN} characters`}
          secure
          autoCapitalize="none"
          icon={<Lock size={17} color={colors.muted} />}
          error={fieldErrors.next}
        />
        <Input
          label="Confirm new password"
          value={confirm}
          onChangeText={(value) => {
            setConfirm(value);
            clearField('confirm');
          }}
          placeholder="Re-enter new password"
          secure
          autoCapitalize="none"
          icon={<Lock size={17} color={colors.muted} />}
          error={fieldErrors.confirm}
          containerStyle={{ marginBottom: 0 }}
        />
      </View>

      <Button label="Update password" onPress={() => void submit()} loading={saving} size="lg" style={{ marginTop: 18 }} />

      {user.email ? (
        <View style={styles.security}>
          <ShieldCheck size={15} color={colors.success} />
          <Text style={styles.securityText}>
            You are signed in as {user.email}. Use a strong password you do not use on other apps.
          </Text>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: colors.ink,
    borderRadius: radius.lg,
    padding: 14,
    marginTop: 6,
  },
  heroIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: { fontFamily: font.bold, fontSize: 13, color: colors.white },
  heroText: { fontFamily: font.medium, fontSize: 10.5, lineHeight: 15, color: 'rgba(255,255,255,0.62)', marginTop: 2 },
  errorBanner: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginTop: 12,
  },
  errorText: { fontFamily: font.medium, fontSize: 11.5, color: colors.danger },
  card: {
    marginTop: 16,
    padding: 14,
    paddingBottom: 16,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    backgroundColor: colors.white,
  },
  security: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: colors.successSoft,
    borderRadius: radius.md,
    padding: 12,
    marginTop: 16,
  },
  securityText: { flex: 1, fontFamily: font.medium, fontSize: 10.5, lineHeight: 16, color: colors.inkSoft },
});
