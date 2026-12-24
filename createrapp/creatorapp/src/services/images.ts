/**
 * Gallery picker + upload helpers for images and videos (permission handling, 10 MB video limit).
 */
import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {
  ApiError,
  uploadImage,
  uploadVideo,
  type PickedImage,
  type UploadKind,
  type UploadedImage,
} from '@/services/api';

export const MAX_VIDEO_BYTES = 10 * 1024 * 1024;

export type PickImageOptions = {
  aspect?: [number, number];
  allowsEditing?: boolean;
  allowsMultipleSelection?: boolean;
  selectionLimit?: number;
  quality?: number;
};

async function ensureLibraryPermission(message: string) {
  if (Platform.OS === 'web') return;
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new ApiError(message, 403);
  }
}

export async function pickImages(options: PickImageOptions = {}): Promise<PickedImage[]> {
  await ensureLibraryPermission('Allow photo library access to upload images.');

  const multiple = options.allowsMultipleSelection ?? false;
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: multiple ? false : options.allowsEditing ?? true,
    allowsMultipleSelection: multiple,
    selectionLimit: options.selectionLimit ?? 1,
    aspect: options.aspect,
    quality: options.quality ?? 0.8,
  });

  if (result.canceled) return [];
  return result.assets;
}

export async function pickVideo(): Promise<ImagePicker.ImagePickerAsset | null> {
  await ensureLibraryPermission('Allow photo library access to upload videos.');

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['videos'],
    allowsEditing: false,
    allowsMultipleSelection: false,
    selectionLimit: 1,
  });

  if (result.canceled || result.assets.length === 0) return null;
  return result.assets[0];
}

export async function pickAndUploadImage(
  kind: UploadKind,
  options: PickImageOptions = {},
): Promise<UploadedImage | null> {
  const assets = await pickImages(options);
  if (assets.length === 0) return null;
  return uploadImage(assets[0], kind);
}

export async function pickAndUploadImages(
  kind: UploadKind,
  options: PickImageOptions = {},
): Promise<UploadedImage[]> {
  const assets = await pickImages(options);
  const uploaded: UploadedImage[] = [];
  for (const asset of assets) {
    uploaded.push(await uploadImage(asset, kind));
  }
  return uploaded;
}

export async function pickAndUploadVideo(
  kind: UploadKind = 'portfolio',
): Promise<UploadedImage | null> {
  const asset = await pickVideo();
  if (!asset) return null;
  if (asset.fileSize && asset.fileSize > MAX_VIDEO_BYTES) {
    throw new ApiError(
      'Video is too large. Maximum size is 10 MB. Pick a shorter clip or a lower quality video.',
      413,
    );
  }
  return uploadVideo(asset, kind);
}
