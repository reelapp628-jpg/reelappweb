/**
 * Gallery picker + upload helpers for images.
 */
import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {
  ApiError,
  uploadImage,
  type PickedImage,
  type UploadKind,
  type UploadedImage,
} from '@/services/api';

export type PickImageOptions = {
  aspect?: [number, number];
  allowsEditing?: boolean;
  allowsMultipleSelection?: boolean;
  selectionLimit?: number;
  quality?: number;
};

export async function pickImages(options: PickImageOptions = {}): Promise<PickedImage[]> {
  if (Platform.OS !== 'web') {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      throw new ApiError('Allow photo library access to upload images.', 403);
    }
  }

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
