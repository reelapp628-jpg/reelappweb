/**
 * Login screen (email/password + optional Auth0).
 */
import React, { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowRight, CheckCircle2, Lock, Mail } from 'lucide-react-native';
import { AppHeader, BottomSheet, Button, Checkbox, Input, Logo, Screen } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { ApiError } from '@/services/api';
import { colors, font } from '@/constants/theme';
import { firstFieldError, isValidEmail } from '@/utils/validation';
import { useGoogleAuth } from '@/hooks/useGoogleAuth';

export default function LoginScreen() {
  const router = useRouter();
  const { showToast, login, loginWithGoogle } = useApp();
  const { signInWithGoogle, ready: googleReady } = useGoogleAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [forgotVisible, setForgotVisible] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotError, setForgotError] = useState('');

  const handleLogin = async () => {
    if (loading || googleLoading) return;
    const nextErrors: { email?: string; password?: string } = {};
    if (!isValidEmail(email)) nextErrors.email = 'Enter a valid email address';
    if (!password) nextErrors.password = 'Enter your password';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setLoading(true);
    try {
      await login(email.trim(), password);
      setLoading(false);
      showToast('Welcome back!');
      router.replace('/home');
    } catch (error) {
      setLoading(false);
      if (error instanceof ApiError && Object.keys(error.fields).length > 0) {
        setErrors({
          email: firstFieldError(error.fields, 'email') || undefined,
          password: firstFieldError(error.fields, 'password') || undefined,
        });
        return;
      }
      showToast(error instanceof Error ? error.message : 'Unable to sign in');
    }
  };

  const handleGoogleLogin = async () => {
    if (loading || googleLoading) return;
    setGoogleLoading(true);
    try {
      const idToken = await signInWithGoogle();
      const session = await loginWithGoogle(idToken);
      showToast(
        session.needsProfileCompletion
          ? 'Welcome! Add your business details from My Profile.'
          : 'Welcome back!',
      );
      router.replace('/home');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Google sign-in failed. Please try again.');
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleReset = () => {
    if (!isValidEmail(forgotEmail)) {
      setForgotError('Enter a valid email address');
      return;
    }
    Linking.openURL(`mailto:support@creatorbook.in?subject=${encodeURIComponent('Password reset request')}&body=${encodeURIComponent(`Please help me reset the password for ${forgotEmail.trim()}.`)}`)
      .catch(() => showToast('Email is unavailable on this device'));
  };

  return (
    <>
      <Screen>
        <AppHeader onBack={() => (router.canGoBack() ? router.back() : router.replace('/welcome'))} />
        <View style={styles.content}>
          <Logo size={22} />
          <Text style={styles.title}>Welcome back</Text>
          <Text style={styles.subtitle}>
            Sign in to discover creators and keep your campaigns moving.
          </Text>

          <Button
            label="Continue with Google"
            variant="outline"
            icon={<Text style={styles.googleMark}>G</Text>}
            onPress={() => void handleGoogleLogin()}
            loading={googleLoading}
            disabled={loading || !googleReady}
            style={{ marginTop: 20 }}
          />
          <View style={styles.dividerRow}>
            <View style={styles.divider} />
            <Text style={styles.dividerText}>OR SIGN IN WITH EMAIL</Text>
            <View style={styles.divider} />
          </View>

          <View style={styles.form}>
            <Input
              label="Email address"
              placeholder="you@business.com"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                setErrors((current) => ({ ...current, email: undefined }));
              }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              icon={<Mail size={18} color={colors.muted} />}
              error={errors.email}
            />
            <Input
              label="Password"
              placeholder="Enter your password"
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                setErrors((current) => ({ ...current, password: undefined }));
              }}
              secure
              autoCapitalize="none"
              icon={<Lock size={18} color={colors.muted} />}
              error={errors.password}
            />
            <View style={styles.optionsRow}>
              <Pressable
                onPress={() => setRemember((value) => !value)}
                style={styles.rememberRow}
                hitSlop={6}
              >
                <Checkbox checked={remember} onPress={() => setRemember((value) => !value)} />
                <Text style={styles.rememberText}>Remember me</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setForgotEmail(email);
                  setForgotVisible(true);
                }}
                hitSlop={8}
              >
                <Text style={styles.forgotText}>Forgot password?</Text>
              </Pressable>
            </View>

            <Button
              label="Sign In"
              onPress={handleLogin}
              loading={loading}
              iconRight={!loading ? <ArrowRight size={18} color={colors.white} /> : undefined}
              style={{ marginTop: 6 }}
            />
          </View>

          <View style={styles.dividerRow}>
            <View style={styles.divider} />
            <Text style={styles.dividerText}>NEW TO CREATORBOOK?</Text>
            <View style={styles.divider} />
          </View>

          <Button
            label="Create a business account"
            variant="outline"
            onPress={() => router.push('/signup')}
          />

          <View style={styles.trustRow}>
            <CheckCircle2 size={14} color={colors.success} />
            <Text style={styles.trustText}>No payment required to browse creators</Text>
          </View>
        </View>
      </Screen>

      <BottomSheet
        visible={forgotVisible}
        onClose={() => {
          setForgotVisible(false);
        }}
        title="Reset your password"
        subtitle="Contact support and include the email on your account."
        footer={<Button label="Email support" onPress={handleReset} />}
      >
        <Input
            label="Email address"
            placeholder="you@business.com"
            value={forgotEmail}
            onChangeText={(text) => {
              setForgotEmail(text);
              setForgotError('');
            }}
            keyboardType="email-address"
            autoCapitalize="none"
            icon={<Mail size={18} color={colors.muted} />}
            error={forgotError}
        />
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 22 },
  googleMark: { color: '#4285F4', fontFamily: font.extraBold, fontSize: 18 },
  title: {
    fontFamily: font.extraBold,
    fontSize: 30,
    lineHeight: 38,
    color: colors.ink,
    letterSpacing: -1,
    marginTop: 28,
  },
  subtitle: {
    fontFamily: font.regular,
    fontSize: 13.5,
    lineHeight: 21,
    color: colors.body,
    marginTop: 9,
    marginBottom: 22,
    maxWidth: 340,
  },
  form: { gap: 15 },
  optionsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rememberRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rememberText: { fontFamily: font.medium, fontSize: 11.5, color: colors.body },
  forgotText: { fontFamily: font.semibold, fontSize: 11.5, color: colors.primary },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 22 },
  divider: { flex: 1, height: 1, backgroundColor: colors.lineSoft },
  dividerText: { fontFamily: font.bold, fontSize: 8.5, color: colors.mutedLight, letterSpacing: 0.8 },
  trustRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 24 },
  trustText: { fontFamily: font.medium, fontSize: 10.5, color: colors.muted },
  resetSuccess: { alignItems: 'center', paddingVertical: 14 },
  resetIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 13,
  },
  resetEmail: { fontFamily: font.bold, fontSize: 14, color: colors.ink },
  resetHint: { fontFamily: font.regular, fontSize: 11, color: colors.muted, marginTop: 6 },
});
