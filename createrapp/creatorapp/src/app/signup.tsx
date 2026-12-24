/**
 * Creator signup screen: creates the account + creator profile.
 */
import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, AtSign, Check, ChevronDown, IndianRupee, Lock, Mail, Phone, UserRound } from 'lucide-react-native';
import { AppText, Button, Input, Sheet } from '@/components/ui';
import { colors, font, radius } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useApp } from '@/context/AppContext';
import { api, ApiError } from '@/services/api';
import { CITIES_BY_STATE, OTHER_OPTION, STATES } from '@/constants/locations';
import type { Category } from '@/constants/types';
import {
  PASSWORD_MIN,
  isWholeNumberInRange,
  isValidEmail,
  isValidHandle,
  isValidIndianMobile,
  isValidPassword,
  normalizeHandle,
} from '@/utils/validation';

const ABOUT_MAX = 400;
const PRICE_MIN = 500;
const PRICE_MAX = 200000;
const FALLBACK_CATEGORIES: Category[] = [
  { id: 'food', name: 'Food & Restaurant', shortName: 'Food', description: '', icon: '' },
  { id: 'fashion', name: 'Fashion & Lifestyle', shortName: 'Fashion', description: '', icon: '' },
  { id: 'fitness', name: 'Fitness & Health', shortName: 'Fitness', description: '', icon: '' },
  { id: 'beauty', name: 'Beauty', shortName: 'Beauty', description: '', icon: '' },
  { id: 'electronics', name: 'Electronics', shortName: 'Tech', description: '', icon: '' },
  { id: 'travel', name: 'Travel', shortName: 'Travel', description: '', icon: '' },
  { id: 'business', name: 'Business & Services', shortName: 'Business', description: '', icon: '' },
];

export default function SignupScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { signup, status } = useAuth();
  const { toast } = useApp();

  const [categories, setCategories] = useState<Category[]>(FALLBACK_CATEGORIES);
  const [form, setForm] = useState({
    name: '',
    handle: '',
    email: '',
    phone: '',
    password: '',
    followersCount: '',
    avgViews: '',
    state: '',
    city: '',
    price: '',
    gender: 'Female' as 'Female' | 'Male',
    about: '',
  });
  const [stateOther, setStateOther] = useState(false);
  const [cityOther, setCityOther] = useState(false);
  const [locationPicker, setLocationPicker] = useState<'state' | 'city' | null>(null);
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState('');

  useEffect(() => {
    let active = true;
    api
      .public<Category[]>('/categories')
      .then((response) => {
        if (active && Array.isArray(response.data) && response.data.length) setCategories(response.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (status === 'signedIn') return <Redirect href="/" />;

  const setField = (key: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: '' }));
  };

  const toggleCategory = (id: string) => {
    setCategoryIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : current.length >= 5 ? current : [...current, id],
    );
    setErrors((current) => ({ ...current, categoryIds: '' }));
  };

  const submit = async () => {
    if (loading) return;
    const nextErrors: Record<string, string> = {};
    if (form.name.trim().length < 2) nextErrors.name = 'Enter your full name.';
    if (!isValidHandle(form.handle)) nextErrors.handle = 'Use 2-40 letters, numbers, dots or underscores.';
    if (!isValidEmail(form.email)) nextErrors.email = 'Enter a valid email address.';
    if (!isValidIndianMobile(form.phone)) nextErrors.phone = 'Enter a valid 10-digit mobile number.';
    if (!isValidPassword(form.password)) nextErrors.password = `Use ${PASSWORD_MIN}-72 characters.`;
    if (!isWholeNumberInRange(form.followersCount, 0, 1_000_000_000)) {
      nextErrors.followersCount = 'Enter your follower count as a whole number.';
    }
    if (!isWholeNumberInRange(form.avgViews, 0, 1_000_000_000)) {
      nextErrors.avgViews = 'Enter your average reel views as a whole number.';
    }
    if (form.state.trim().length < 2) nextErrors.state = stateOther ? 'Enter your state.' : 'Choose your state.';
    if (form.city.trim().length < 2) nextErrors.city = cityOther ? 'Enter your city.' : 'Choose your city.';
    if (!categoryIds.length) nextErrors.categoryIds = 'Choose at least one category.';
    else if (categoryIds.length > 5) nextErrors.categoryIds = 'Choose up to 5 categories.';
    if (!isWholeNumberInRange(form.price, PRICE_MIN, PRICE_MAX)) {
      nextErrors.price = `Set a whole-number starting price between ₹${PRICE_MIN} and ₹${PRICE_MAX.toLocaleString('en-IN')}.`;
    }
    if (form.about.trim().length > ABOUT_MAX) nextErrors.about = `Keep your bio under ${ABOUT_MAX} characters.`;

    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      setBanner('Please check the highlighted fields.');
      return;
    }

    setLoading(true);
    setBanner('');
    setErrors({});
    try {
      await signup({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        phone: form.phone.trim(),
        followersCount: Number(form.followersCount),
        avgViews: Number(form.avgViews),
        handle: normalizeHandle(form.handle),
        state: form.state,
        city: form.city,
        categoryIds,
        price: Number(form.price),
        gender: form.gender,
        about: form.about.trim(),
      });
      toast('Profile created! Verification may take up to 24 hours.', 'success');
      router.replace('/');
    } catch (caught) {
      if (caught instanceof ApiError) {
        setBanner(caught.message);
        setErrors(caught.fields);
      } else {
        setBanner('Could not create your account. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 34 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/welcome'))}
            style={styles.back}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={20} color={colors.ink} />
          </Pressable>
          <AppText variant="h3">Create your studio</AppText>
          <View style={{ width: 40 }} />
        </View>

        <View style={styles.body}>
          <AppText variant="h1" style={{ marginTop: 10 }}>
            Let&apos;s set up your creator profile
          </AppText>
          <AppText variant="body" color={colors.muted} style={{ marginTop: 7 }}>
            This is what brands see when they want to book you.
          </AppText>

          {banner ? (
            <View style={styles.banner}>
              <AppText variant="label" color={colors.danger} style={{ fontFamily: font.medium }}>
                {banner}
              </AppText>
            </View>
          ) : null}

          <AppText style={styles.sectionLabel}>BASIC DETAILS</AppText>
          <Input
            label="Full name"
            placeholder="Your full name"
            value={form.name}
            onChangeText={(value) => setField('name', value)}
            icon={<UserRound size={17} color={colors.muted} />}
            error={errors.name}
            autoComplete="name"
          />
          <Input
            label="Instagram handle"
            placeholder="@your.handle"
            value={form.handle}
            onChangeText={(value) => setField('handle', value)}
            icon={<AtSign size={17} color={colors.muted} />}
            error={errors.handle}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Input
            label="Email address"
            placeholder="you@example.com"
            value={form.email}
            onChangeText={(value) => setField('email', value)}
            icon={<Mail size={17} color={colors.muted} />}
            error={errors.email}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />
          <Input
            label="Phone number"
            placeholder="+91 98765 43210"
            value={form.phone}
            onChangeText={(value) => setField('phone', value)}
            icon={<Phone size={17} color={colors.muted} />}
            error={errors.phone}
            keyboardType="phone-pad"
          />
          <Input
            label="Password"
            placeholder={`At least ${PASSWORD_MIN} characters`}
            value={form.password}
            onChangeText={(value) => setField('password', value)}
            icon={<Lock size={17} color={colors.muted} />}
            error={errors.password}
            secureTextEntry
            autoComplete="new-password"
          />

          <AppText style={styles.sectionLabel}>AUDIENCE STATS</AppText>
          <Input
            label="Instagram followers"
            placeholder="e.g. 12500"
            value={form.followersCount}
            onChangeText={(value) => setField('followersCount', value.replace(/[^0-9]/g, ''))}
            error={errors.followersCount}
            keyboardType="number-pad"
          />
          <Input
            label="Average reel views"
            placeholder="e.g. 3000"
            value={form.avgViews}
            onChangeText={(value) => setField('avgViews', value.replace(/[^0-9]/g, ''))}
            error={errors.avgViews}
            keyboardType="number-pad"
            containerStyle={{ marginTop: 14 }}
          />

          <AppText style={styles.sectionLabel}>WHERE YOU CREATE</AppText>
          <AppText variant="label" style={{ marginBottom: 8, marginTop: 0 }}>State</AppText>
          <Pressable
            onPress={() => setLocationPicker('state')}
            style={[styles.selectTrigger, errors.state && styles.selectTriggerError]}
            accessibilityRole="button"
            accessibilityLabel={`State: ${stateOther ? OTHER_OPTION : form.state || 'not selected'}`}
            accessibilityState={{ expanded: locationPicker === 'state' }}
          >
            <AppText variant="label" color={form.state ? colors.ink : colors.muted}>
              {stateOther ? OTHER_OPTION : form.state || 'Select state'}
            </AppText>
            <ChevronDown size={18} color={colors.muted} />
          </Pressable>
          {stateOther ? (
            <Input
              label="State name"
              placeholder="Enter your state"
              value={form.state}
              onChangeText={(value) => setField('state', value)}
              error={errors.state}
              containerStyle={{ marginTop: 10 }}
            />
          ) : errors.state ? (
            <AppText variant="tiny" color={colors.danger}>{errors.state}</AppText>
          ) : null}

          <AppText variant="label" style={{ marginBottom: 8, marginTop: 14 }}>City</AppText>
          {stateOther ? (
            <Input
              label="City name"
              placeholder="Enter your city"
              value={form.city}
              onChangeText={(value) => setField('city', value)}
              error={errors.city}
              containerStyle={{ marginBottom: 0 }}
            />
          ) : (
            <>
              <Pressable
                onPress={() => {
                  if (form.state) setLocationPicker('city');
                }}
                disabled={!form.state}
                style={[
                  styles.selectTrigger,
                  errors.city && styles.selectTriggerError,
                  !form.state && styles.selectTriggerDisabled,
                ]}
                accessibilityRole="button"
                accessibilityLabel={`City: ${cityOther ? OTHER_OPTION : form.city || 'not selected'}`}
                accessibilityState={{ disabled: !form.state, expanded: locationPicker === 'city' }}
              >
                <AppText variant="label" color={form.city ? colors.ink : colors.muted}>
                  {cityOther ? OTHER_OPTION : form.city || (form.state ? 'Select city' : 'Select state first')}
                </AppText>
                <ChevronDown size={18} color={colors.muted} />
              </Pressable>
              {cityOther ? (
                <Input
                  label="City name"
                  placeholder="Enter your city"
                  value={form.city}
                  onChangeText={(value) => setField('city', value)}
                  error={errors.city}
                  containerStyle={{ marginTop: 10 }}
                />
              ) : errors.city ? (
                <AppText variant="tiny" color={colors.danger} style={{ marginTop: 4 }}>{errors.city}</AppText>
              ) : null}
            </>
          )}

          <Sheet
            visible={locationPicker !== null}
            onClose={() => setLocationPicker(null)}
            title={locationPicker === 'state' ? 'Select state' : 'Select city'}
          >
            {(locationPicker === 'state'
              ? [...STATES, OTHER_OPTION]
              : [...(CITIES_BY_STATE[form.state] || []), OTHER_OPTION]
            ).map((option) => {
              const selected =
                option === OTHER_OPTION
                  ? locationPicker === 'state'
                    ? stateOther
                    : cityOther
                  : locationPicker === 'state'
                    ? !stateOther && form.state === option
                    : !cityOther && form.city === option;
              return (
                <Pressable
                  key={option}
                  onPress={() => {
                    if (locationPicker === 'state') {
                      if (option === OTHER_OPTION) {
                        setField('state', '');
                        setStateOther(true);
                      } else {
                        setField('state', option);
                        setStateOther(false);
                      }
                      setField('city', '');
                      setCityOther(false);
                    } else if (option === OTHER_OPTION) {
                      setField('city', '');
                      setCityOther(true);
                    } else {
                      setField('city', option);
                      setCityOther(false);
                    }
                    setLocationPicker(null);
                  }}
                  style={styles.selectOption}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                >
                  <AppText variant="label" color={selected ? colors.primaryDark : colors.ink}>
                    {option}
                  </AppText>
                  {selected ? <Check size={17} color={colors.primary} strokeWidth={2.5} /> : null}
                </Pressable>
              );
            })}
          </Sheet>

          <AppText style={styles.sectionLabel}>Your Reel Category</AppText>
          <View style={styles.categoryGrid}>
            {categories.map((category) => {
              const active = categoryIds.includes(category.id);
              return (
                <Pressable
                  key={category.id}
                  onPress={() => toggleCategory(category.id)}
                  style={[styles.categoryChip, active && styles.categoryActive]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                >
                  <AppText variant="label" color={active ? colors.primaryDark : colors.inkSoft}>
                    {category.shortName}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
          {errors.categoryIds ? (
            <AppText variant="tiny" color={colors.danger} style={{ marginTop: 5 }}>
              {errors.categoryIds}
            </AppText>
          ) : (
            <AppText variant="tiny" style={{ marginTop: 6 }}>
              Choose up to 5 — you can change this later.
            </AppText>
          )}

          <AppText style={styles.sectionLabel}>PRICING & PROFILE</AppText>
          <Input
            label="Starting price per reel (₹)"
            placeholder="2000"
            value={form.price}
            onChangeText={(value) => setField('price', value.replace(/[^0-9]/g, ''))}
            icon={<IndianRupee size={17} color={colors.muted} />}
            error={errors.price}
            keyboardType="number-pad"
          />

          <AppText variant="label" style={{ marginBottom: 8 }}>
            Gender
          </AppText>
          <View style={styles.chipRow}>
            {(['Female', 'Male'] as const).map((gender) => {
              const active = form.gender === gender;
              return (
                <Pressable
                  key={gender}
                  onPress={() => setForm((current) => ({ ...current, gender }))}
                  style={[styles.chip, active && styles.chipActive]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                >
                  <AppText variant="label" color={active ? colors.white : colors.inkSoft}>
                    {gender}
                  </AppText>
                </Pressable>
              );
            })}
          </View>

          <Input
            label="Short bio (optional)"
            placeholder="Tell brands what kind of content you make."
            value={form.about}
            onChangeText={(value) => setField('about', value)}
            multiline
            maxLength={ABOUT_MAX}
            error={errors.about}
            containerStyle={{ marginTop: 16 }}
          />

          <Button
            label="Create account"
            onPress={submit}
            loading={loading}
            size="lg"
            style={{ marginTop: 8 }}
          />
          <AppText variant="tiny" style={{ textAlign: 'center', marginTop: 10, lineHeight: 17 }}>
            By creating an account you agree to CreatorBook&apos;s creator terms and payout policy.
          </AppText>

          <Pressable onPress={() => router.push('/login')} style={styles.footerLink} accessibilityRole="button">
            <AppText variant="body" color={colors.muted}>
              Already a creator? <AppText variant="label" color={colors.primaryDark}>Log in</AppText>
            </AppText>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 6,
  },
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { paddingHorizontal: 22, paddingTop: 8 },
  banner: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginTop: 16,
  },
  sectionLabel: {
    fontFamily: font.bold,
    fontSize: 10.5,
    letterSpacing: 1.6,
    color: colors.muted,
    marginTop: 26,
    marginBottom: 12,
  },
  selectTrigger: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  selectTriggerError: { borderColor: colors.danger },
  selectTriggerDisabled: { opacity: 0.6 },
  selectOption: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.lineSoft,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  chipActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  categoryActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  footerLink: { alignItems: 'center', marginTop: 20 },
});
