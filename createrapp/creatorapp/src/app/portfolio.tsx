/**
 * Portfolio management screen: upload photos/videos to Cloudinary, paste image/video links,
 * preview videos and remove work samples (max 12 items).
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Images, ImagePlus, Link2, Play, Plus, Trash2, Video, X } from 'lucide-react-native';
import {
  AppHeader,
  AppText,
  Button,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  Page,
  Sheet,
} from '@/components/ui';
import { colors, font, radius } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { useFocusQuery } from '@/hooks/useFocusQuery';
import { api, ApiError } from '@/services/api';
import { pickAndUploadImages, pickAndUploadVideo } from '@/services/images';
import { isVideoUrl, videoThumbnailUrl } from '@/utils/media';
import { isValidHttpUrl } from '@/utils/validation';
import type { AuthUser, CreatorProfile } from '@/constants/types';

const MAX_PORTFOLIO = 12;

function VideoPreview({ uri, onClose }: { uri: string; onClose: () => void }) {
  const player = useVideoPlayer(uri, (instance) => {
    instance.loop = false;
    instance.play();
  });

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.previewWrap}>
        <VideoView
          player={player}
          style={styles.previewVideo}
          contentFit="contain"
          nativeControls
          fullscreenOptions={{ enable: true }}
        />
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close video"
          style={styles.previewClose}
        >
          <X size={18} color={colors.white} />
        </Pressable>
      </View>
    </Modal>
  );
}

export default function PortfolioScreen() {
  const router = useRouter();
  const { profile: cached, updateProfile } = useAuth();
  const { toast } = useApp();
  const query = useFocusQuery<{ profile: CreatorProfile; user: AuthUser }>(
    useCallback(
      () => api.get<{ profile: CreatorProfile; user: AuthUser }>('/creator/profile').then((r) => r.data),
      [],
    ),
  );
  const profile = query.data?.profile || cached;
  const [override, setOverride] = useState<string[] | null>(null);
  const images = override ?? profile?.portfolio ?? [];
  const [sheetOpen, setSheetOpen] = useState(false);
  const [url, setUrl] = useState('');
  const [urlError, setUrlError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<'photos' | 'video' | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const persist = async (next: string[], message: string) => {
    setSaving(true);
    const previous = images;
    setOverride(next);
    try {
      const response = await api.patch<{ profile: CreatorProfile; user: AuthUser }>(
        '/creator/profile',
        { portfolio: next },
      );
      if (!mounted.current) return;
      query.setData(response.data);
      updateProfile(response.data.profile, response.data.user);
      toast(message, 'success');
    } catch (error) {
      if (mounted.current) setOverride(previous);
      toast(error instanceof ApiError ? error.message : 'Could not update your portfolio.', 'error');
    } finally {
      if (mounted.current) setSaving(false);
    }
  };

  const closeSheet = () => {
    if (uploading || saving) return;
    setSheetOpen(false);
    setUrlError('');
  };

  const add = async () => {
    if (saving || uploading) return;
    const value = url.trim();
    if (!value) {
      setUrlError('Paste an image or video link.');
      return;
    }
    if (!isValidHttpUrl(value)) {
      setUrlError('Paste a valid link that starts with http:// or https://');
      return;
    }
    if (images.length >= MAX_PORTFOLIO) {
      setUrlError(`You can add up to ${MAX_PORTFOLIO} portfolio items.`);
      return;
    }
    if (images.includes(value)) {
      setUrlError('This link is already in your portfolio.');
      return;
    }
    setUrlError('');
    await persist([...images, value], 'Work sample added.');
    setUrl('');
    setSheetOpen(false);
  };

  const uploadPhotos = async () => {
    const remaining = MAX_PORTFOLIO - images.length;
    if (remaining <= 0 || saving || uploading) return;
    setUploading('photos');
    try {
      const uploaded = await pickAndUploadImages('portfolio', {
        allowsMultipleSelection: true,
        selectionLimit: remaining,
        allowsEditing: false,
        quality: 0.85,
      });
      if (uploaded.length === 0) return;
      const next = [...images, ...uploaded.slice(0, remaining).map((item) => item.url)];
      await persist(
        next,
        uploaded.length === 1
          ? 'Photo added to portfolio.'
          : `${uploaded.length} photos added to portfolio.`,
      );
      setUrl('');
      setSheetOpen(false);
    } catch (error) {
      toast(error instanceof ApiError ? error.message : 'Could not upload the photos.', 'error');
    } finally {
      if (mounted.current) setUploading(null);
    }
  };

  const uploadVideo = async () => {
    const remaining = MAX_PORTFOLIO - images.length;
    if (remaining <= 0 || saving || uploading) return;
    setUploading('video');
    try {
      const uploaded = await pickAndUploadVideo('portfolio');
      if (!uploaded) return;
      await persist([...images, uploaded.url], 'Video added to portfolio.');
      setUrl('');
      setSheetOpen(false);
    } catch (error) {
      toast(error instanceof ApiError ? error.message : 'Could not upload the video.', 'error');
    } finally {
      if (mounted.current) setUploading(null);
    }
  };

  const remove = (value: string) => {
    if (saving || uploading) return;
    void persist(
      images.filter((item) => item !== value),
      'Work sample removed.',
    );
  };

  if (!profile) {
    return (
      <Page header={<AppHeader title="Portfolio" onBack={() => router.back()} />}>
        {query.error ? (
          <ErrorState message={query.error} onRetry={query.reload} />
        ) : (
          <LoadingState label="Loading portfolio…" />
        )}
      </Page>
    );
  }

  const remaining = MAX_PORTFOLIO - images.length;

  return (
    <>
      <Page
        header={
          <AppHeader
            title="Portfolio"
            subtitle={`${images.length} of ${MAX_PORTFOLIO} work samples`}
            onBack={() => router.back()}
          />
        }
        refreshing={query.refreshing}
        onRefresh={query.refetch}
      >
        <View style={styles.tip}>
          <View style={styles.tipIcon}>
            <Images size={16} color={colors.primaryDark} />
          </View>
          <AppText variant="tiny" style={{ flex: 1, lineHeight: 16 }}>
            Add your best work to help businesses choose and book you.
          </AppText>
        </View>

        {images.length === 0 ? (
          <EmptyState
            icon={<ImagePlus size={24} color={colors.primaryDark} />}
            title="Show off your best work"
            message="Upload a photo or video, or paste a public link."
          />
        ) : (
          <View style={styles.grid}>
            {images.map((item, index) => {
              const video = isVideoUrl(item);
              const poster = video ? videoThumbnailUrl(item) : item;
              return (
                <View key={`${item}-${index}`} style={styles.tile}>
                  {poster ? (
                    <Image source={{ uri: poster }} style={styles.image} contentFit="cover" transition={200} />
                  ) : (
                    <View style={styles.videoFallback}>
                      <Video size={26} color={colors.primaryDark} />
                      <AppText variant="tiny" color={colors.muted} style={{ marginTop: 6 }}>
                        Video
                      </AppText>
                    </View>
                  )}
                  <View style={styles.tileOverlay} />
                  {video ? (
                    <Pressable
                      onPress={() => setPreview(item)}
                      accessibilityRole="button"
                      accessibilityLabel="Play video"
                      style={styles.playButtonWrap}
                    >
                      <View style={styles.playButton}>
                        <Play size={16} color={colors.white} fill={colors.white} />
                      </View>
                    </Pressable>
                  ) : null}
                  <View style={styles.tileNumber}>
                    <AppText style={styles.tileNumberText}>{index + 1}</AppText>
                  </View>
                  <Pressable
                    onPress={() => remove(item)}
                    disabled={saving || uploading !== null}
                    accessibilityRole="button"
                    accessibilityLabel="Remove work sample"
                    style={({ pressed }) => [styles.remove, pressed && { opacity: 0.7 }]}
                  >
                    <Trash2 size={14} color={colors.white} />
                  </Pressable>
                </View>
              );
            })}

            {images.length < MAX_PORTFOLIO ? (
              <Pressable
                onPress={() => setSheetOpen(true)}
                style={({ pressed }) => [styles.addTile, pressed && { opacity: 0.7 }]}
                accessibilityRole="button"
                accessibilityLabel="Add work sample"
              >
                <Plus size={22} color={colors.primaryDark} />
                <AppText variant="tiny" color={colors.primaryDark} style={{ fontFamily: font.semibold }}>
                  Add work
                </AppText>
              </Pressable>
            ) : null}
          </View>
        )}

        <Button
          label="Add work"
          variant="secondary"
          icon={<ImagePlus size={16} color={colors.primaryDark} />}
          onPress={() => setSheetOpen(true)}
          disabled={images.length >= MAX_PORTFOLIO || saving || uploading !== null}
          style={{ marginTop: 20 }}
        />

        <AppText variant="tiny" style={{ textAlign: 'center', marginTop: 12, lineHeight: 16 }}>
          Use public links. Your work appears on your profile.
        </AppText>

        <Sheet
          visible={sheetOpen}
          onClose={closeSheet}
          title="Add work sample"
          footer={
            <Button
              label="Add link to portfolio"
              variant="secondary"
              onPress={() => void add()}
              loading={saving && uploading === null}
              disabled={uploading !== null}
            />
          }
        >
          <Button
            label={uploading === 'photos' ? 'Uploading photos…' : `Upload photos (${remaining} left)`}
            icon={<ImagePlus size={16} color={colors.white} />}
            onPress={() => void uploadPhotos()}
            loading={uploading === 'photos'}
            disabled={uploading !== null ? uploading !== 'photos' : saving}
            style={{ marginBottom: 10 }}
          />
          <Button
            label={uploading === 'video' ? 'Uploading video…' : 'Upload video'}
            variant="secondary"
            icon={<Video size={16} color={colors.primaryDark} />}
            onPress={() => void uploadVideo()}
            loading={uploading === 'video'}
            disabled={uploading !== null ? uploading !== 'video' : saving}
            style={{ marginBottom: 14 }}
          />
          <AppText variant="tiny" style={{ marginBottom: 14, lineHeight: 16 }}>
            Pick photos or one video from your gallery. Photos up to 5 MB each, videos up to 10 MB.
            You can add up to {remaining} more {remaining === 1 ? 'item' : 'items'}.
          </AppText>
          <Input
            label="Or paste an image / video URL"
            placeholder="https://..."
            value={url}
            onChangeText={(value) => {
              setUrl(value);
              setUrlError('');
            }}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            icon={<Link2 size={16} color={colors.muted} />}
            error={urlError}
            maxLength={500}
            containerStyle={{ marginBottom: 8 }}
          />
          <AppText variant="tiny" style={{ lineHeight: 16 }}>
            Paste a direct image link or a video link (for example an .mp4 link). For Instagram,
            open the post, copy the media address and paste it here.
          </AppText>
        </Sheet>

        <Pressable
          onPress={() => router.push('/edit-profile')}
          style={({ pressed }) => [styles.editRow, pressed && { opacity: 0.7 }]}
        >
          <AppText variant="label" color={colors.primaryDark}>
            Edit profile details
          </AppText>
        </Pressable>
      </Page>

      {preview ? <VideoPreview key={preview} uri={preview} onClose={() => setPreview(null)} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  tip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    padding: 12,
    marginTop: 6,
    marginBottom: 16,
  },
  tipIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: {
    width: '47.7%',
    aspectRatio: 0.82,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.surfaceWarm,
  },
  image: { width: '100%', height: '100%' },
  videoFallback: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(23,19,15,0.10)',
  },
  playButtonWrap: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(23,19,15,0.60)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileNumber: {
    position: 'absolute',
    left: 9,
    bottom: 9,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(23,19,15,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileNumberText: { fontFamily: font.bold, fontSize: 10, color: colors.white },
  remove: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(23,19,15,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addTile: {
    width: '47.7%',
    aspectRatio: 0.82,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  editRow: { alignItems: 'center', paddingVertical: 16 },
  previewWrap: {
    flex: 1,
    backgroundColor: 'rgba(3,7,18,0.96)',
    justifyContent: 'center',
  },
  previewVideo: { width: '100%', height: '72%' },
  previewClose: {
    position: 'absolute',
    top: 54,
    right: 18,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
