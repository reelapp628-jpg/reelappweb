/**
 * Change password screen for the logged-in creator.
 */
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Eye, EyeOff, KeyRound, Lock, ShieldCheck } from 'lucide-react-native';
import {
  AppHeader,
  AppText,
  Button,
  Card,
  Input,
  Page,
} from '@/components/ui';
import { colors, font, radius } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { api, ApiError } from '@/services/api';
import { PASSWORD_MIN, PASSWORD_MAX, isValidPassword } from '@/utils/validation';

type FieldErrors = { current?: string; next?: string; confirm?: string };

export default function ChangePasswordScreen() {
  const router = useRouter();
  const { toast } = useApp();
  const { user } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const clearField = (key: keyof FieldErrors) => {
    setFieldErrors((existing) => ({ ...existing, [key]: undefined }));
    setError('');
  };

  const submit = async () => {
    if (saving) return;
    const nextErrors: FieldErrors = {};
    if (!current) nextErrors.current = 'Enter your current password.';
    if (!isValidPassword(next)) nextErrors.next = `New password must be ${PASSWORD_MIN}-${PASSWORD_MAX} characters.`;
    if (!confirm) nextErrors.confirm = 'Re-enter your new password.';
    else if (next && next !== confirm) nextErrors.confirm = 'New password and confirmation do not match.';
    if (!nextErrors.next && next && next === current) nextErrors.next = 'Choose a password different from your current one.';
    setFieldErrors(nextErrors);
    setError('');
    if (Object.keys(nextErrors).length) return;

    setSaving(true);
    try {
      await api.post('/auth/change-password', {
        currentPassword: current,
        newPassword: next,
      });
      toast('Password updated successfully.', 'success');
      router.back();
    } catch (caught) {
      if (caught instanceof ApiError && Object.keys(caught.fields).length) {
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

  const eye = (
    <Pressable
      onPress={() => setShow((value) => !value)}
      hitSlop={8}
      accessibilityLabel={show ? 'Hide passwords' : 'Show passwords'}
      accessibilityRole="button"
    >
      {show ? <EyeOff size={17} color={colors.muted} /> : <Eye size={17} color={colors.muted} />}
    </Pressable>
  );

  return (
    <Page header={<AppHeader title="Change password" onBack={() => router.back()} />}>
      <View style={styles.hero}>
        <View style={styles.heroIcon}>
          <KeyRound size={20} color={colors.white} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="label" color={colors.white} style={{ fontFamily: font.bold }}>
            Keep your studio secure
          </AppText>
          <AppText variant="tiny" color="rgba(255,255,255,0.62)" style={{ marginTop: 2 }}>
            Use at least {PASSWORD_MIN} characters with a mix of letters and numbers.
          </AppText>
        </View>
      </View>

      {error ? (
        <View style={styles.errorBanner}>
          <AppText variant="label" color={colors.danger} style={{ fontFamily: font.medium }}>
            {error}
          </AppText>
        </View>
      ) : null}

      <Card style={{ marginTop: 16 }}>
        <Input
          label="Current password"
          value={current}
          onChangeText={(value) => {
            setCurrent(value);
            clearField('current');
          }}
          placeholder="Enter current password"
          secureTextEntry={!show}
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
          secureTextEntry={!show}
          autoCapitalize="none"
          icon={<Lock size={17} color={colors.muted} />}
          right={eye}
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
          secureTextEntry={!show}
          autoCapitalize="none"
          icon={<Lock size={17} color={colors.muted} />}
          error={fieldErrors.confirm}
          containerStyle={{ marginBottom: 0 }}
        />
      </Card>

      <Button
        label="Update password"
        onPress={submit}
        loading={saving}
        size="lg"
        style={{ marginTop: 18 }}
      />

      <View style={styles.security}>
        <ShieldCheck size={15} color={colors.success} />
        <AppText variant="tiny" style={{ flex: 1, lineHeight: 16 }}>
          You are signed in as {user?.email}. Changing your password signs out other devices
          automatically.
        </AppText>
      </View>

      <View style={styles.tips}>
        <AppText variant="label" style={{ fontFamily: font.bold, marginBottom: 8 }}>
          Password tips
        </AppText>
        {[
          'Use 8 or more characters.',
          'Mix upper case, lower case and numbers.',
          'Never reuse your Instagram password.',
          'Do not share it with anyone, even support.',
        ].map((tip) => (
          <View key={tip} style={styles.tipRow}>
            <View style={styles.dot} />
            <AppText variant="tiny" style={{ flex: 1 }}>
              {tip}
            </AppText>
          </View>
        ))}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: colors.dark,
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
  errorBanner: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginTop: 12,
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
  tips: {
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    padding: 14,
    marginTop: 14,
  },
  tipRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 7 },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
});
