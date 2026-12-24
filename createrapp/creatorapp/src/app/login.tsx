/**
 * Creator login screen (email/password).
 */
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, Sparkles } from 'lucide-react-native';
import { AppText, Button, Input } from '@/components/ui';
import { colors, font, radius } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useApp } from '@/context/AppContext';
import { ApiError } from '@/services/api';
import { isValidEmail } from '@/utils/validation';

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { login, status } = useAuth();
  const { toast } = useApp();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});

  if (status === 'signedIn') return <Redirect href="/" />;

  const submit = async () => {
    if (loading) return;
    const nextFields: Record<string, string> = {};
    if (!isValidEmail(email)) nextFields.email = 'Enter a valid email address.';
    if (!password) nextFields.password = 'Enter your password.';
    setFields(nextFields);
    if (Object.keys(nextFields).length) {
      setError('Please check the highlighted fields.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await login(email.trim(), password);
      toast('Welcome back!', 'success');
      router.replace('/');
    } catch (caught) {
      if (caught instanceof ApiError) {
        if (Object.keys(caught.fields).length) {
          setFields(caught.fields);
          setError('');
        } else {
          setError(caught.message);
        }
      } else {
        setError('Could not log you in. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 28 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/welcome'))}
          style={styles.back}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <ArrowLeft size={20} color={colors.ink} />
        </Pressable>

        <View style={styles.logo}>
          <Sparkles size={20} color={colors.white} />
        </View>

        <AppText variant="h1" style={{ marginTop: 20 }}>
          Welcome back
        </AppText>
        <AppText variant="body" color={colors.muted} style={{ marginTop: 7, marginBottom: 26 }}>
          Log in to your studio and check what&apos;s waiting for you.
        </AppText>

        {error ? (
          <View style={styles.errorBanner}>
            <AppText variant="label" color={colors.danger} style={{ fontFamily: font.medium }}>
              {error}
            </AppText>
          </View>
        ) : null}

        <Input
          label="Email address"
          placeholder="you@example.com"
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            setFields((current) => ({ ...current, email: '' }));
            setError('');
          }}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
          icon={<Mail size={17} color={colors.muted} />}
          error={fields.email}
        />

        <Input
          label="Password"
          placeholder="Your password"
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            setFields((current) => ({ ...current, password: '' }));
            setError('');
          }}
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          autoComplete="password"
          icon={<Lock size={17} color={colors.muted} />}
          error={fields.password}
          right={
            <Pressable
              onPress={() => setShowPassword((value) => !value)}
              hitSlop={8}
              accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={17} color={colors.muted} /> : <Eye size={17} color={colors.muted} />}
            </Pressable>
          }
          onSubmitEditing={submit}
          returnKeyType="go"
        />

        <Button label="Log in" onPress={submit} loading={loading} size="lg" style={{ marginTop: 8 }} />

        <Pressable onPress={() => router.push('/signup')} style={styles.footerLink} accessibilityRole="button">
          <AppText variant="body" color={colors.muted}>
            New to CreatorBook? <AppText variant="label" color={colors.primaryDark}>Create an account</AppText>
          </AppText>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingHorizontal: 22, flexGrow: 1 },
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 26,
  },
  logo: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBanner: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginBottom: 16,
  },
  footerLink: { alignItems: 'center', marginTop: 20 },
});
