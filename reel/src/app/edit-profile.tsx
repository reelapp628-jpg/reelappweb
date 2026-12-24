/**
 * Edit business profile screen including avatar upload.
 */
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  AtSign,
  BriefcaseBusiness,
  Camera,
  Check,
  MapPin,
  Phone,
  Store,
  UserRound,
} from 'lucide-react-native';
import { AppHeader, Avatar, BottomSheet, Button, Input, Screen } from '@/components/ui';
import { CitySheet, SelectField } from '@/components/Pickers';
import { useApp } from '@/context/AppContext';
import { colors, font, radius } from '@/constants/theme';
import { City } from '@/constants/types';
import { ApiError } from '@/services/api';
import { pickAndUploadImage } from '@/services/images';
import { firstFieldError, isValidEmail, isValidIndianMobile } from '@/utils/validation';

const BIO_MAX = 400;

const BUSINESS_TYPES = ['Fashion & Apparel', 'Café & Restaurant', 'Beauty & Salon', 'Fitness Studio', 'Electronics', 'Other'];

export default function EditProfileScreen() {
  const router = useRouter();
  const { user, updateUser, showToast } = useApp();
  const [form, setForm] = useState({
    name: user.name,
    email: user.email,
    phone: user.phone,
    businessName: user.businessName,
    businessType: user.businessType,
    city: user.city,
    bio: user.bio,
  });
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [cityVisible, setCityVisible] = useState(false);
  const [businessTypeVisible, setBusinessTypeVisible] = useState(false);
  const [avatar, setAvatar] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);

  const setField = (key: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const changePhoto = async () => {
    if (uploadingPhoto) return;
    setUploadingPhoto(true);
    try {
      const uploaded = await pickAndUploadImage('avatar', { aspect: [1, 1] });
      if (!uploaded) return;
      await updateUser({ avatar: uploaded.url });
      setAvatar(uploaded.url);
      showToast('Profile photo updated');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Could not upload the photo. Please try again.',
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const validate = () => {
    const next: Record<string, string | undefined> = {};
    if (form.name.trim().length < 2) next.name = 'Enter your full name';
    if (!isValidEmail(form.email)) next.email = 'Enter a valid email address';
    if (!isValidIndianMobile(form.phone)) next.phone = 'Enter a valid 10-digit phone number';
    if (form.businessName.trim().length < 2) next.businessName = 'Enter your business name';
    if (!form.city) next.city = 'Select your city';
    if (form.bio.trim().length > BIO_MAX) next.bio = `Keep your bio under ${BIO_MAX} characters`;
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const save = async () => {
    if (saving) return;
    if (!validate()) {
      showToast('Please check the highlighted fields');
      return;
    }
    setSaving(true);
    try {
      await updateUser({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        businessName: form.businessName.trim(),
        businessType: form.businessType,
        city: form.city as City,
        bio: form.bio.trim(),
      });
      showToast('Profile updated successfully');
      if (router.canGoBack()) router.back();
      else router.replace('/profile');
    } catch (error) {
      if (error instanceof ApiError && Object.keys(error.fields).length > 0) {
        setErrors({
          name: firstFieldError(error.fields, 'name') || undefined,
          email: firstFieldError(error.fields, 'email') || undefined,
          phone: firstFieldError(error.fields, 'phone') || undefined,
          businessName: firstFieldError(error.fields, 'businessName') || undefined,
          businessType: firstFieldError(error.fields, 'businessType') || undefined,
          city: firstFieldError(error.fields, 'city') || undefined,
          bio: firstFieldError(error.fields, 'bio') || undefined,
        });
        showToast('Please check the highlighted fields');
      } else {
        showToast(error instanceof Error ? error.message : 'Unable to update profile');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Screen
        footer={
          <View style={styles.footerInner}>
            <Button
              label="Save changes"
              onPress={() => void save()}
              loading={saving}
              icon={!saving ? <Check size={17} color={colors.white} strokeWidth={2.8} /> : undefined}
            />
          </View>
        }
      >
        <AppHeader
          title="Edit Profile"
          onBack={() => (router.canGoBack() ? router.back() : router.replace('/profile'))}
        />

        <View style={styles.avatarSection}>
          <View style={styles.avatarWrap}>
            <Avatar source={avatar || user.avatar} size={97} ring />
            <Pressable
              onPress={() => void changePhoto()}
              disabled={uploadingPhoto}
              accessibilityRole="button"
              accessibilityLabel="Change profile photo"
              style={styles.cameraButton}
            >
              {uploadingPhoto ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Camera size={14} color={colors.white} />
              )}
            </Pressable>
          </View>
          <Text style={styles.avatarTitle}>{form.name || 'Your name'}</Text>
          <Pressable
            onPress={() => void changePhoto()}
            disabled={uploadingPhoto}
            style={styles.changePhoto}
          >
            <Text style={styles.changePhotoText}>
              {uploadingPhoto ? 'Uploading photo…' : 'Change profile photo'}
            </Text>
          </Pressable>
        </View>

        <Text style={styles.groupLabel}>PERSONAL DETAILS</Text>
        <View style={styles.form}>
          <Input
            label="Full name"
            placeholder="Your full name"
            value={form.name}
            onChangeText={(text) => setField('name', text)}
            icon={<UserRound size={17} color={colors.muted} />}
            error={errors.name}
          />
          <Input
            label="Email address"
            placeholder="you@business.com"
            value={form.email}
            onChangeText={(text) => setField('email', text)}
            keyboardType="email-address"
            autoCapitalize="none"
            icon={<AtSign size={17} color={colors.muted} />}
            error={errors.email}
          />
          <Input
            label="Phone number"
            placeholder="+91 98765 43210"
            value={form.phone}
            onChangeText={(text) => setField('phone', text)}
            keyboardType="phone-pad"
            icon={<Phone size={17} color={colors.muted} />}
            error={errors.phone}
          />
        </View>

        <Text style={styles.groupLabel}>BUSINESS DETAILS</Text>
        <View style={styles.form}>
          <Input
            label="Business name"
            placeholder="Your business name"
            value={form.businessName}
            onChangeText={(text) => setField('businessName', text)}
            icon={<Store size={17} color={colors.muted} />}
            error={errors.businessName}
          />
          <SelectField
            label="Business type"
            value={form.businessType}
            placeholder="Select business type"
            onPress={() => setBusinessTypeVisible(true)}
            icon={<BriefcaseBusiness size={16} color={colors.muted} />}
          />
          <SelectField
            label="City"
            value={form.city}
            placeholder="Select city"
            onPress={() => setCityVisible(true)}
            icon={<MapPin size={16} color={colors.muted} />}
            error={errors.city}
          />
          <Input
            label="About your business"
            placeholder="Tell creators what makes your business special..."
            value={form.bio}
            onChangeText={(text) => setField('bio', text)}
            multiline
            inputStyle={{ minHeight: 84 }}
            error={errors.bio}
            maxLength={BIO_MAX}
            right={<Text style={styles.counter}>{form.bio.length}/{BIO_MAX}</Text>}
          />
        </View>

        <View style={styles.note}>
          <Text style={styles.noteText}>
            Your business details help creators prepare for the shoot. These are only shared with creators you book.
          </Text>
        </View>
      </Screen>

      <CitySheet
        visible={cityVisible}
        onClose={() => setCityVisible(false)}
        value={form.city}
        onSelect={(city: City) => {
          setForm((current) => ({ ...current, city }));
          setErrors((current) => ({ ...current, city: undefined }));
        }}
      />
      <OptionSheet
        visible={businessTypeVisible}
        value={form.businessType}
        title="Business type"
        options={BUSINESS_TYPES}
        onSelect={(businessType) => setField('businessType', businessType)}
        onClose={() => setBusinessTypeVisible(false)}
      />
    </>
  );
}

function OptionSheet({
  visible,
  value,
  title,
  options,
  onSelect,
  onClose,
}: {
  visible: boolean;
  value: string;
  title: string;
  options: string[];
  onSelect: (value: string) => void;
  onClose: () => void;
}) {
  return (
    <BottomSheet visible={visible} title={title} onClose={onClose}>
      {options.map((option) => {
        const selected = option === value;
        return (
          <Pressable
            key={option}
            onPress={() => {
              onSelect(option);
              onClose();
            }}
            style={[styles.optionRow, selected && styles.optionRowSelected]}
          >
            <Text style={[styles.optionText, selected && { color: colors.primary, fontFamily: font.bold }]}>{option}</Text>
            {selected ? <Check size={16} color={colors.primary} strokeWidth={2.6} /> : null}
          </Pressable>
        );
      })}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  avatarSection: { alignItems: 'center', marginTop: 12, marginBottom: 5 },
  avatarWrap: { position: 'relative' },
  cameraButton: {
    position: 'absolute',
    right: 1,
    bottom: 3,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.primary,
    borderWidth: 2.5,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarTitle: { fontFamily: font.bold, fontSize: 16, color: colors.ink, marginTop: 11 },
  changePhoto: { marginTop: 5, paddingVertical: 4, paddingHorizontal: 6 },
  changePhotoText: { fontFamily: font.semibold, fontSize: 10.5, color: colors.primary },
  groupLabel: { fontFamily: font.bold, fontSize: 8.5, color: colors.muted, letterSpacing: 1.2, marginTop: 24, marginBottom: 11 },
  form: { gap: 15 },
  counter: { fontFamily: font.medium, fontSize: 8.5, color: colors.mutedLight },
  note: { marginTop: 20, padding: 11, borderRadius: radius.sm, backgroundColor: colors.surface },
  noteText: { fontFamily: font.regular, fontSize: 9.5, lineHeight: 14, color: colors.muted },
  footerInner: { width: '100%', maxWidth: 480, alignSelf: 'center' },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    paddingHorizontal: 12,
    borderRadius: radius.sm,
    marginBottom: 2,
  },
  optionRowSelected: { backgroundColor: colors.primarySoft },
  optionText: { fontFamily: font.medium, fontSize: 12.5, color: colors.inkSoft },
});
