/**
 * Business signup screen.
 */
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowRight, Building2, CheckCircle2, Lock, Mail, MapPin, Phone, UserRound } from 'lucide-react-native';
import { AppHeader, BottomSheet, Button, Checkbox, Input, Logo, Screen } from '@/components/ui';
import { CitySheet, SelectField } from '@/components/Pickers';
import { useApp } from '@/context/AppContext';
import { ApiError } from '@/services/api';
import { colors, font, radius } from '@/constants/theme';
import { City } from '@/constants/types';
import {
  PASSWORD_MIN,
  firstFieldError,
  isValidEmail,
  isValidIndianMobile,
  isValidPassword,
} from '@/utils/validation';
import { useGoogleAuth } from '@/hooks/useGoogleAuth';

interface Errors {
  name?: string;
  email?: string;
  phone?: string;
  business?: string;
  city?: string;
  password?: string;
  confirm?: string;
  terms?: string;
}

export default function SignupScreen() {
  const router = useRouter();
  const { selectedCity, signup, loginWithGoogle, showToast } = useApp();
  const { signInWithGoogle, ready: googleReady } = useGoogleAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [business, setBusiness] = useState('');
  const [city, setCity] = useState<City>(selectedCity);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [cityVisible, setCityVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [termsVisible, setTermsVisible] = useState(false);

  const passwordScore = Math.min(
    3,
    (password.length >= PASSWORD_MIN ? 1 : 0) + (/[0-9]/.test(password) ? 1 : 0) + (/[^a-zA-Z0-9]/.test(password) ? 1 : 0),
  );

  const handleSignup = async () => {
    if (loading || googleLoading) return;
    const next: Errors = {};
    if (name.trim().length < 2) next.name = 'Enter your full name';
    if (!isValidEmail(email)) next.email = 'Enter a valid email address';
    if (!isValidIndianMobile(phone)) next.phone = 'Enter a valid 10-digit mobile number starting with 6-9';
    if (business.trim().length < 2) next.business = 'Enter your business name';
    if (!city) next.city = 'Select your city';
    if (!isValidPassword(password)) next.password = `Use at least ${PASSWORD_MIN} characters`;
    if (confirm !== password) next.confirm = 'Passwords do not match';
    if (!terms) next.terms = 'Please accept the Terms and Privacy Policy';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setLoading(true);
    try {
      await signup({
        name: name.trim(), email: email.trim(), password,
        phone: `+91 ${phone.replace(/\D/g, '')}`, businessName: business.trim(),
        businessType: '', city,
      });
      setLoading(false);
      showToast('Your CreatorBook account is ready');
      router.replace('/home');
    } catch (error) {
      setLoading(false);
      if (error instanceof ApiError && Object.keys(error.fields).length > 0) {
        const serverErrors: Errors = {
          name: firstFieldError(error.fields, 'name') || undefined,
          email: firstFieldError(error.fields, 'email') || undefined,
          phone: firstFieldError(error.fields, 'phone') || undefined,
          business: firstFieldError(error.fields, 'businessName') || undefined,
          city: firstFieldError(error.fields, 'city') || undefined,
          password: firstFieldError(error.fields, 'password') || undefined,
          confirm: firstFieldError(error.fields, 'confirm') || undefined,
        };
        setErrors(serverErrors);
        showToast('Please check the highlighted fields');
        return;
      }
      showToast(error instanceof Error ? error.message : 'Unable to create account');
    }
  };

  const handleGoogleSignup = async () => {
    if (loading || googleLoading) return;
    setGoogleLoading(true);
    try {
      const idToken = await signInWithGoogle();
      const session = await loginWithGoogle(idToken);
      showToast(
        session.needsProfileCompletion
          ? 'Account created. Add business details from My Profile when ready.'
          : 'Welcome to CreatorBook!',
      );
      router.replace('/home');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Google sign-up failed. Please try again.');
    } finally {
      setGoogleLoading(false);
    }
  };

  const clearError = (key: keyof Errors) => setErrors((current) => ({ ...current, [key]: undefined }));

  return (
    <>
      <Screen>
        <AppHeader onBack={() => (router.canGoBack() ? router.back() : router.replace('/welcome'))} />
        <View style={styles.content}>
          <Logo size={22} />
          <View style={styles.headingRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Create your account</Text>
              <Text style={styles.subtitle}>Find creators, book campaigns and grow your business.</Text>
            </View>
            <View style={styles.stepBadge}><Text style={styles.stepBadgeText}>1 / 1</Text></View>
          </View>

          <View style={styles.benefitStrip}>
            {[
              { icon: <CheckCircle2 size={13} color={colors.success} />, text: 'No setup fee' },
              { icon: <MapPin size={13} color={colors.primary} />, text: 'Local creators' },
            ].map((item) => (
              <View key={item.text} style={styles.benefitItem}>
                {item.icon}
                <Text style={styles.benefitText}>{item.text}</Text>
              </View>
            ))}
            <Text style={styles.benefitDivider}>•</Text>
            <Text style={styles.benefitText}>Takes 2 minutes</Text>
          </View>

          <Button
            label="Continue with Google"
            variant="outline"
            icon={<Text style={styles.googleMark}>G</Text>}
            onPress={() => void handleGoogleSignup()}
            loading={googleLoading}
            disabled={loading || !googleReady}
            style={{ marginTop: 18 }}
          />
          <Text style={styles.googleTerms}>
            By continuing with Google, you agree to our{' '}
            <Text style={styles.termsLink} onPress={() => setTermsVisible(true)}>Terms of Service</Text>
            {' '}and{' '}
            <Text style={styles.termsLink} onPress={() => setTermsVisible(true)}>Privacy Policy</Text>.
          </Text>
          <View style={styles.dividerRow}>
            <View style={styles.divider} />
            <Text style={styles.dividerText}>OR CREATE WITH EMAIL</Text>
            <View style={styles.divider} />
          </View>

          <View style={styles.form}>
            <Input
              label="Full name"
              placeholder="e.g. Your full name"
              value={name}
              onChangeText={(text) => {
                setName(text);
                clearError('name');
              }}
              autoCapitalize="words"
              icon={<UserRound size={18} color={colors.muted} />}
              error={errors.name}
            />
            <Input
              label="Email address"
              placeholder="you@business.com"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                clearError('email');
              }}
              keyboardType="email-address"
              autoCapitalize="none"
              icon={<Mail size={18} color={colors.muted} />}
              error={errors.email}
            />
            <Input
              label="Mobile number"
              placeholder="98765 43210"
              value={phone}
              onChangeText={(text) => {
                setPhone(text);
                clearError('phone');
              }}
              keyboardType="phone-pad"
              icon={<Phone size={18} color={colors.muted} />}
              error={errors.phone}
            />
            <Input
              label="Business name"
              placeholder="e.g. Your Business Name"
              value={business}
              onChangeText={(text) => {
                setBusiness(text);
                clearError('business');
              }}
              icon={<Building2 size={18} color={colors.muted} />}
              error={errors.business}
            />
            <View style={{ zIndex: 2 }}>
              <SelectField
                label="City"
                value={city}
                placeholder="Select your city"
                onPress={() => setCityVisible(true)}
                icon={<MapPin size={17} color={colors.muted} />}
                error={errors.city}
              />
            </View>
            <View>
              <Input
                label="Create password"
                placeholder={`At least ${PASSWORD_MIN} characters`}
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  clearError('password');
                }}
                secure
                autoCapitalize="none"
                icon={<Lock size={18} color={colors.muted} />}
                error={errors.password}
              />
              {password.length > 0 ? (
                <View style={styles.strengthRow}>
                  {[0, 1, 2].map((index) => (
                    <View
                      key={index}
                      style={[
                        styles.strengthBar,
                        index < passwordScore && {
                          backgroundColor:
                            passwordScore === 1 ? colors.danger : passwordScore === 2 ? colors.warning : colors.success,
                        },
                      ]}
                    />
                  ))}
                  <Text
                    style={[
                      styles.strengthText,
                      {
                        color:
                          passwordScore === 1 ? colors.danger : passwordScore === 2 ? colors.warning : colors.success,
                      },
                    ]}
                  >
                    {passwordScore === 1 ? 'Weak' : passwordScore === 2 ? 'Good' : 'Strong'}
                  </Text>
                </View>
              ) : null}
            </View>
            <Input
              label="Confirm password"
              placeholder="Re-enter your password"
              value={confirm}
              onChangeText={(text) => {
                setConfirm(text);
                clearError('confirm');
              }}
              secure
              autoCapitalize="none"
              icon={<Lock size={18} color={colors.muted} />}
              error={errors.confirm}
            />
          </View>

          <View style={styles.termsBlock}>
            <Checkbox
              checked={terms}
              onPress={() => {
                setTerms((value) => !value);
                clearError('terms');
              }}
            />
            <Text style={styles.termsText}>
              I agree to CreatorBook’s{' '}
              <Text style={styles.termsLink} onPress={() => setTermsVisible(true)}>
                Terms of Service
              </Text>{' '}
              and{' '}
              <Text style={styles.termsLink} onPress={() => setTermsVisible(true)}>
                Privacy Policy
              </Text>
              .
            </Text>
          </View>
          {errors.terms ? <Text style={styles.termsError}>{errors.terms}</Text> : null}

          <Button
            label="Create Account"
            onPress={handleSignup}
            loading={loading}
            iconRight={!loading ? <ArrowRight size={18} color={colors.white} /> : undefined}
          />
          <View style={styles.loginRow}>
            <Text style={styles.loginPrompt}>Already have an account?</Text>
            <Pressable onPress={() => router.push('/login')} hitSlop={8}>
              <Text style={styles.loginLink}>Sign in</Text>
            </Pressable>
          </View>
          <Text style={styles.disclaimer}>
            By continuing you agree to receive booking updates from CreatorBook. You can change this in Settings.
          </Text>
        </View>
      </Screen>

      <CitySheet
        visible={cityVisible}
        onClose={() => setCityVisible(false)}
        value={city}
        onSelect={(value) => {
          setCity(value);
          clearError('city');
        }}
      />

      <BottomSheet
        visible={termsVisible}
        onClose={() => setTermsVisible(false)}
        title="Terms & privacy"
        subtitle="A quick, human-readable summary."
        footer={<Button label="Got it" onPress={() => setTermsVisible(false)} />}
      >
        <Text style={styles.legalTitle}>Using CreatorBook</Text>
        <Text style={styles.legalText}>
          CreatorBook is a marketplace that connects businesses with independent creators. Creator availability,
          pricing and deliverables are confirmed at the time of booking. Your activity is associated with your
          account.
        </Text>
        <Text style={styles.legalTitle}>Your data</Text>
        <Text style={styles.legalText}>
          We use your business details to personalise creator recommendations and booking confirmations.
        </Text>
        <Text style={styles.legalTitle}>Content & conduct</Text>
        <Text style={styles.legalText}>
          Creators retain ownership of their content. Businesses receive usage rights as agreed in each promotion
          package. Be respectful, transparent and accurate in every collaboration.
        </Text>
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 18, paddingBottom: 8 },
  googleMark: { color: '#4285F4', fontFamily: font.extraBold, fontSize: 18 },
  googleTerms: { fontFamily: font.regular, fontSize: 9.5, lineHeight: 15, color: colors.muted, textAlign: 'center', marginTop: 8 },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 18 },
  divider: { flex: 1, height: 1, backgroundColor: colors.line },
  dividerText: { color: colors.muted, fontFamily: font.bold, fontSize: 8, letterSpacing: 0.8 },
  headingRow: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 26, gap: 10 },
  title: { fontFamily: font.extraBold, fontSize: 29, lineHeight: 36, color: colors.ink, letterSpacing: -1 },
  subtitle: { fontFamily: font.regular, fontSize: 13, lineHeight: 20, color: colors.body, marginTop: 7, maxWidth: 300 },
  stepBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.full, backgroundColor: colors.primarySoft },
  stepBadgeText: { fontFamily: font.bold, fontSize: 9, color: colors.primary },
  benefitStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 18,
    marginBottom: 23,
    flexWrap: 'wrap',
    gap: 6,
  },
  benefitItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  benefitText: { fontFamily: font.medium, fontSize: 9.5, color: colors.body },
  benefitDivider: { color: colors.mutedLight, fontSize: 10 },
  form: { gap: 14 },
  strengthRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 7, paddingHorizontal: 2 },
  strengthBar: { width: 36, height: 3.5, borderRadius: 2, backgroundColor: colors.line },
  strengthText: { fontFamily: font.semibold, fontSize: 9.5, marginLeft: 3 },
  termsBlock: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, marginTop: 18 },
  termsText: { flex: 1, fontFamily: font.regular, fontSize: 10.5, lineHeight: 16, color: colors.muted },
  termsLink: { fontFamily: font.semibold, color: colors.primary },
  termsError: { fontFamily: font.medium, fontSize: 10.5, color: colors.danger, marginTop: 5, marginLeft: 30 },
  loginRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 4, marginTop: 16 },
  loginPrompt: { fontFamily: font.regular, fontSize: 11.5, color: colors.muted },
  loginLink: { fontFamily: font.bold, fontSize: 11.5, color: colors.primary },
  disclaimer: {
    fontFamily: font.regular,
    fontSize: 9,
    lineHeight: 14,
    color: colors.mutedLight,
    textAlign: 'center',
    marginTop: 15,
    paddingHorizontal: 18,
  },
  legalTitle: { fontFamily: font.bold, fontSize: 12.5, color: colors.ink, marginTop: 12, marginBottom: 4 },
  legalText: { fontFamily: font.regular, fontSize: 11.5, lineHeight: 18, color: colors.body },
});
