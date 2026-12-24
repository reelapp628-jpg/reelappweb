/**
 * Edit profile screen: profile details, niche, pricing, UPI and profile/cover photo uploads.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import {
  AtSign,
  ImagePlus,
  IndianRupee,
  Timer,
  UserRound,
  Wallet,
} from 'lucide-react-native';
import {
  AppHeader,
  AppText,
  Button,
  Card,
  ErrorState,
  Input,
  LoadingState,
  Page,
} from '@/components/ui';
import { colors, font, radius } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { useFocusQuery } from '@/hooks/useFocusQuery';
import { api, ApiError } from '@/services/api';
import { pickAndUploadImage } from '@/services/images';
import { CITIES_BY_STATE, OTHER_OPTION, STATES } from '@/constants/locations';
import type { AuthUser, Category, CreatorProfile } from '@/constants/types';
import {
  isWholeNumberInRange,
  isValidHandle,
  isValidHttpUrl,
  isValidUpi,
  normalizeHandle,
} from '@/utils/validation';

const LANGUAGES = ['Hindi', 'English', 'Chhattisgarhi', 'Marathi'];
const ABOUT_MAX = 400;
const PRICE_MIN = 500;
const PRICE_MAX = 200000;

export default function EditProfileScreen() {
  const router = useRouter();
  const { profile: cached } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);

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
        if (active) setCategories(response.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const profile = query.data?.profile || cached;

  return (
    <Page header={<AppHeader title="Edit profile" onBack={() => router.back()} />}>
      {profile ? (
        <ProfileForm
          profile={profile}
          user={query.data?.user || null}
          categories={categories}
        />
      ) : query.error ? (
        <ErrorState message={query.error} onRetry={query.reload} />
      ) : (
        <LoadingState label="Loading your profile…" />
      )}
    </Page>
  );
}

function ProfileForm({
  profile,
  user,
  categories,
}: {
  profile: CreatorProfile;
  user: AuthUser | null;
  categories: Category[];
}) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { toast } = useApp();
  const { updateProfile } = useAuth();
  const avatarSize = Math.min(144, Math.max(96, width * 0.31));
  const coverHeight = Math.min(320, Math.max(200, width * 0.45));
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [upiOverride, setUpiOverride] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState<'image' | 'cover' | null>(null);
  const [form, setForm] = useState({
    name: profile.name,
    handle: profile.handle,
    state: profile.state || '',
    city: profile.city || '',
    price: String(profile.price),
    gender: profile.gender,
    about: profile.about,
    responseTime: profile.responseTime,
    image: profile.image || '',
    cover: profile.cover || '',
  });
  const [stateOther, setStateOther] = useState(
    Boolean(profile.state && !STATES.includes(profile.state as (typeof STATES)[number])),
  );
  const [cityOther, setCityOther] = useState(
    Boolean(profile.city && !(CITIES_BY_STATE[profile.state] || []).includes(profile.city)),
  );
  const [categoryIds, setCategoryIds] = useState<string[]>(profile.categoryIds);
  const [languages, setLanguages] = useState<string[]>(
    profile.languages.length ? profile.languages : ['Hindi', 'English'],
  );

  const clearError = (key: string) => {
    setErrors((current) => (current[key] ? { ...current, [key]: '' } : current));
    setBanner('');
  };

  const setField = (key: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    clearError(key);
  };

  const payoutUpi = upiOverride ?? user?.payoutUpi ?? '';

  const uploadPhoto = async (field: 'image' | 'cover') => {
    if (uploadingPhoto) return;
    setUploadingPhoto(field);
    try {
      const uploaded = await pickAndUploadImage(field === 'cover' ? 'cover' : 'avatar', {
        aspect: field === 'cover' ? [16, 9] : [1, 1],
      });
      if (!uploaded) return;
      setField(field, uploaded.url);
      toast(field === 'cover' ? 'Cover photo uploaded.' : 'Profile photo uploaded.', 'success');
    } catch (error) {
      toast(error instanceof ApiError ? error.message : 'Could not upload the photo.', 'error');
    } finally {
      setUploadingPhoto(null);
    }
  };

  const toggleCategory = (id: string) => {
    setCategoryIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : current.length >= 5
          ? current
          : [...current, id],
    );
    clearError('categoryIds');
  };

  const toggleLanguage = (item: string) => {
    setLanguages((current) =>
      current.includes(item)
        ? current.filter((value) => value !== item)
        : current.length >= 6
          ? current
          : [...current, item],
    );
    clearError('languages');
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (form.name.trim().length < 2) next.name = 'Enter your full name.';
    if (!isValidHandle(form.handle)) next.handle = 'Use 2-40 letters, numbers, dots or underscores.';
    if (form.about.trim().length > ABOUT_MAX) next.about = `Keep your bio under ${ABOUT_MAX} characters.`;
    if (form.state.trim().length < 2) next.state = stateOther ? 'Enter your state.' : 'Choose your state.';
    if (form.city.trim().length < 2) next.city = cityOther ? 'Enter your city.' : 'Choose your city.';
    if (!categoryIds.length) next.categoryIds = 'Choose at least one category.';
    else if (categoryIds.length > 5) next.categoryIds = 'Choose up to 5 categories.';
    if (!isWholeNumberInRange(form.price, PRICE_MIN, PRICE_MAX)) {
      next.price = `Set a whole-number price between ₹${PRICE_MIN} and ₹${PRICE_MAX.toLocaleString('en-IN')}.`;
    }
    if (payoutUpi.trim() && !isValidUpi(payoutUpi)) next.payoutUpi = 'Enter a valid UPI ID (for example name@bank).';
    if (!languages.length) next.languages = 'Add at least one language.';
    else if (languages.length > 6) next.languages = 'Choose up to 6 languages.';
    if (form.responseTime.trim().length < 2) next.responseTime = 'Enter your typical response time.';
    else if (form.responseTime.trim().length > 60) next.responseTime = 'Response time is too long.';
    if (form.image.trim() && !isValidHttpUrl(form.image)) next.image = 'Enter a valid http(s) image URL.';
    if (form.cover.trim() && !isValidHttpUrl(form.cover)) next.cover = 'Enter a valid http(s) cover URL.';
    setErrors(next);
    if (Object.keys(next).length) {
      setBanner('Please check the highlighted fields.');
      return false;
    }
    return true;
  };

  const save = async () => {
    if (saving) return;
    if (!validate()) return;
    setSaving(true);
    setBanner('');
    try {
      const payload: Record<string, unknown> = {
        name: form.name.trim(),
        handle: normalizeHandle(form.handle),
        state: form.state,
        city: form.city,
        price: Number(form.price),
        gender: form.gender,
        about: form.about.trim(),
        categoryIds,
        languages,
        responseTime: form.responseTime.trim(),
        payoutUpi: payoutUpi.trim(),
        image: form.image.trim(),
        cover: form.cover.trim(),
      };

      const response = await api.patch<{ profile: CreatorProfile; user: AuthUser }>(
        '/creator/profile',
        payload,
      );
      updateProfile(response.data.profile, response.data.user);
      toast('Profile updated. Brands will see the latest version.', 'success');
      router.back();
    } catch (error) {
      if (error instanceof ApiError && Object.keys(error.fields).length) {
        setErrors(error.fields);
        setBanner('Please check the highlighted fields.');
      } else {
        setBanner(error instanceof ApiError ? error.message : 'Could not save your profile.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {banner ? (
        <View style={styles.banner}>
          <AppText variant="label" color={colors.danger} style={{ fontFamily: font.medium }}>
            {banner}
          </AppText>
        </View>
      ) : null}

      <AppText style={styles.sectionLabel}>BASIC DETAILS</AppText>
      <Card>
        <Input
          label="Full name"
          value={form.name}
          onChangeText={(value) => setField('name', value)}
          icon={<UserRound size={17} color={colors.muted} />}
          error={errors.name}
        />
        <Input
          label="Instagram handle"
          value={form.handle}
          onChangeText={(value) => setField('handle', value)}
          icon={<AtSign size={17} color={colors.muted} />}
          autoCapitalize="none"
          autoCorrect={false}
          error={errors.handle}
        />
        <Input
          label="About you"
          value={form.about}
          onChangeText={(value) => setField('about', value)}
          multiline
          maxLength={ABOUT_MAX}
          error={errors.about}
          containerStyle={{ marginBottom: 0 }}
        />
      </Card>

      <AppText style={styles.sectionLabel}>LOCATION</AppText>
      <Card>
        <AppText variant="label" style={{ marginBottom: 8 }}>
          State
        </AppText>
        <View style={styles.chipRow}>
          {STATES.map((state) => {
            const active = !stateOther && form.state === state;
            return (
              <Pressable
                key={state}
                onPress={() => {
                  setField('state', state);
                  setStateOther(false);
                  setField('city', '');
                  setCityOther(false);
                }}
                style={[styles.chip, active && styles.chipActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <AppText variant="label" color={active ? colors.white : colors.inkSoft}>
                  {state}
                </AppText>
              </Pressable>
            );
          })}
          <Pressable
            onPress={() => {
              setField('state', '');
              setStateOther(true);
              setField('city', '');
              setCityOther(false);
            }}
            style={[styles.chip, stateOther && styles.chipActive]}
            accessibilityRole="button"
            accessibilityState={{ selected: stateOther }}
          >
            <AppText variant="label" color={stateOther ? colors.white : colors.inkSoft}>
              {OTHER_OPTION}
            </AppText>
          </Pressable>
        </View>
        {stateOther ? (
          <Input
            label="State name"
            placeholder="Enter your state"
            value={form.state}
            onChangeText={(value) => setField('state', value)}
            error={errors.state}
            containerStyle={{ marginTop: 10, marginBottom: 0 }}
          />
        ) : errors.state ? (
          <AppText variant="tiny" color={colors.danger} style={{ marginTop: 6 }}>
            {errors.state}
          </AppText>
        ) : null}
        <AppText variant="label" style={{ marginBottom: 8, marginTop: 14 }}>
          City
        </AppText>
        {stateOther ? (
          <Input
            label="City name"
            placeholder="Enter your city"
            value={form.city}
            onChangeText={(value) => setField('city', value)}
            error={errors.city}
            containerStyle={{ marginBottom: 0 }}
          />
        ) : !form.state ? (
          <>
            <AppText variant="tiny" color={colors.muted}>Choose your state first.</AppText>
            {errors.city ? (
              <AppText variant="tiny" color={colors.danger} style={{ marginTop: 4 }}>
                {errors.city}
              </AppText>
            ) : null}
          </>
        ) : (
          <>
            <View style={styles.chipRow}>
              {CITIES_BY_STATE[form.state].map((city) => {
                const active = !cityOther && form.city === city;
                return (
                  <Pressable
                    key={city}
                    onPress={() => {
                      setField('city', city);
                      setCityOther(false);
                    }}
                    style={[styles.chip, active && styles.chipActive]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <AppText variant="label" color={active ? colors.white : colors.inkSoft}>
                      {city}
                    </AppText>
                  </Pressable>
                );
              })}
              <Pressable
                onPress={() => {
                  setField('city', '');
                  setCityOther(true);
                }}
                style={[styles.chip, cityOther && styles.chipActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: cityOther }}
              >
                <AppText variant="label" color={cityOther ? colors.white : colors.inkSoft}>
                  {OTHER_OPTION}
                </AppText>
              </Pressable>
            </View>
            {cityOther ? (
              <Input
                label="City name"
                placeholder="Enter your city"
                value={form.city}
                onChangeText={(value) => setField('city', value)}
                error={errors.city}
                containerStyle={{ marginTop: 10, marginBottom: 0 }}
              />
            ) : errors.city ? (
              <AppText variant="tiny" color={colors.danger} style={{ marginTop: 6 }}>
                {errors.city}
              </AppText>
            ) : null}
          </>
        )}
      </Card>

      <AppText style={styles.sectionLabel}>NICHE</AppText>
      <Card>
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
                <AppText
                  variant="label"
                  color={active ? colors.primaryDark : colors.inkSoft}
                  style={{ fontFamily: active ? font.bold : font.medium }}
                >
                  {category.shortName}
                </AppText>
              </Pressable>
            );
          })}
        </View>
        {errors.categoryIds ? (
          <AppText variant="tiny" color={colors.danger} style={{ marginTop: 8 }}>
            {errors.categoryIds}
          </AppText>
        ) : (
          <AppText variant="tiny" style={{ marginTop: 8 }}>
            Pick up to 5 categories that match your content.
          </AppText>
        )}
      </Card>

      <AppText style={styles.sectionLabel}>PRICING & PAYOUTS</AppText>
      <Card>
        <Input
          label="Starting price per reel (₹)"
          value={form.price}
          onChangeText={(value) => setField('price', value.replace(/[^0-9]/g, ''))}
          icon={<IndianRupee size={17} color={colors.muted} />}
          keyboardType="number-pad"
          error={errors.price}
        />
        <Input
          label="Payout UPI ID"
          value={payoutUpi}
          onChangeText={(value) => {
            setUpiOverride(value);
            clearError('payoutUpi');
          }}
          placeholder="yourname@upi"
          icon={<Wallet size={17} color={colors.muted} />}
          autoCapitalize="none"
          autoCorrect={false}
          error={errors.payoutUpi}
          containerStyle={{ marginBottom: 0 }}
        />
      </Card>

      <AppText style={styles.sectionLabel}>LANGUAGES</AppText>
      <Card>
        <View style={styles.chipRow}>
          {LANGUAGES.map((item) => {
            const active = languages.includes(item);
            return (
              <Pressable
                key={item}
                onPress={() => toggleLanguage(item)}
                style={[styles.chip, active && styles.chipActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <AppText variant="label" color={active ? colors.white : colors.inkSoft}>
                  {item}
                </AppText>
              </Pressable>
            );
          })}
        </View>
        {errors.languages ? (
          <AppText variant="tiny" color={colors.danger} style={{ marginTop: 8 }}>
            {errors.languages}
          </AppText>
        ) : null}
      </Card>

     
      <Card>
       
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
      </Card>

      <AppText style={styles.sectionLabel}>PHOTOS</AppText>
      <Card>
        <View style={styles.photoRow}>
          <View
            style={[
              styles.avatarPreview,
              { width: avatarSize, height: avatarSize, borderRadius: avatarSize / 2 },
            ]}
          >
            {form.image ? (
              <Image
                source={{ uri: form.image }}
                style={styles.avatarImage}
                contentFit="cover"
                transition={200}
              />
            ) : (
              <UserRound size={Math.round(avatarSize * 0.32)} color={colors.muted} />
            )}
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="label">Profile photo</AppText>
            <AppText variant="tiny" style={{ marginTop: 3, lineHeight: 15 }}>
              Shown on your public profile and in booking requests.
            </AppText>
            <Button
              label={uploadingPhoto === 'image' ? 'Uploading…' : 'Upload photo'}
              variant="secondary"
              size="sm"
              loading={uploadingPhoto === 'image'}
              disabled={uploadingPhoto !== null}
              onPress={() => void uploadPhoto('image')}
              icon={<ImagePlus size={15} color={colors.primaryDark} />}
              style={{ marginTop: 10 }}
            />
          </View>
        </View>

        <View style={{ marginTop: 20 }}>
          <AppText variant="label" style={{ marginBottom: 8 }}>
            Cover photo
          </AppText>
          <View style={[styles.coverPreview, { height: coverHeight }]}>
            {form.cover ? (
              <Image
                source={{ uri: form.cover }}
                style={styles.coverImage}
                contentFit="cover"
                transition={200}
              />
            ) : (
              <AppText variant="tiny">No cover photo yet</AppText>
            )}
          </View>
          <Button
            label={uploadingPhoto === 'cover' ? 'Uploading…' : 'Upload cover'}
            variant="secondary"
            size="sm"
            loading={uploadingPhoto === 'cover'}
            disabled={uploadingPhoto !== null}
            onPress={() => void uploadPhoto('cover')}
            icon={<ImagePlus size={15} color={colors.primaryDark} />}
            style={{ marginTop: 10 }}
          />
        </View>
      </Card>

      <Button
        label="Save changes"
        onPress={save}
        loading={saving}
        size="lg"
        style={{ marginTop: 22 }}
      />
      <AppText variant="tiny" style={{ textAlign: 'center', marginTop: 10, lineHeight: 16 }}>
        Your profile is visible to businesses browsing CreatorBook. Keep pricing and availability
        up to date.
      </AppText>
    </>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginTop: 6,
    marginBottom: 4,
  },
  sectionLabel: {
    fontFamily: font.bold,
    fontSize: 10.5,
    letterSpacing: 1.6,
    color: colors.muted,
    marginTop: 22,
    marginBottom: 9,
    paddingHorizontal: 2,
  },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatarPreview: {
    overflow: 'hidden',
    backgroundColor: colors.surfaceWarm,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: { width: '100%', height: '100%' },
  coverPreview: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.surfaceWarm,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverImage: { width: '100%', height: '100%' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surfaceWarm,
  },
  chipActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surfaceWarm,
  },
  categoryActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
});
