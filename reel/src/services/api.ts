/**
 * API client: base URL resolution, JWT requests, error handling, media URLs and image upload helpers.
 */
import Constants from 'expo-constants';
import { Platform } from 'react-native';

function resolveOrigin() {
  const explicit = process.env.EXPO_PUBLIC_API_URL;
  if (explicit) return explicit.replace(/\/+$/, '');
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri && Platform.OS !== 'web') {
    const host = hostUri.split(':')[0];
    if (host && host !== 'localhost' && host !== '127.0.0.1') return `http://${host}:5000`;
  }
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return `${window.location.protocol}//${window.location.hostname}:5000`;
  }
  return Platform.OS === 'android' ? 'http://10.0.2.2:5000' : 'http://localhost:5000';
}

export const API_ORIGIN = resolveOrigin();
const API_BASE = `${API_ORIGIN}/api/v1`;
let token: string | null = null;
let unauthorized: (() => void) | null = null;

export function setAuthToken(value: string | null) { token = value; }
export function setUnauthorizedHandler(handler: (() => void) | null) { unauthorized = handler; }

export function mediaUrl(path?: string | null): string {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) {
    try {
      const url = new URL(path);
      if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
        const origin = new URL(API_ORIGIN);
        url.protocol = origin.protocol;
        url.hostname = origin.hostname;
        url.port = origin.port;
        return url.toString();
      }
    } catch { /* Keep the original URL. */ }
    return path;
  }
  return `${API_ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`;
}

export class ApiError extends Error {
  constructor(message: string, public status = 500, public fields: Record<string, string> = {}) {
    super(message);
    this.name = 'ApiError';
  }
}

export type ApiMeta = { total: number; page: number; limit: number; pages: number };

type Envelope<T> = { success: boolean; data: T; message?: string; errors?: { field: string; message: string }[]; meta?: ApiMeta };

export type UploadKind = 'avatar' | 'cover' | 'portfolio' | 'general';

export type UploadedImage = {
  url: string;
  publicId: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
  kind: UploadKind;
};

export type PickedImage = {
  uri: string;
  fileName?: string | null;
  mimeType?: string | null;
  file?: unknown;
};

function guessImageType(name: string, uri: string) {
  const source = `${name} ${uri}`.toLowerCase();
  if (source.includes('.png')) return 'image/png';
  if (source.includes('.webp')) return 'image/webp';
  if (source.includes('.gif')) return 'image/gif';
  if (source.includes('.heic')) return 'image/heic';
  if (source.includes('.heif')) return 'image/heif';
  if (source.includes('.avif')) return 'image/avif';
  return 'image/jpeg';
}

export async function uploadImage(
  asset: PickedImage,
  kind: UploadKind = 'general',
): Promise<UploadedImage> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60000);

  try {
    const fallbackName = `upload-${Date.now()}.jpg`;
    const fileName = asset.fileName || fallbackName;
    const form = new FormData();

    if (Platform.OS === 'web') {
      const blob =
        asset.file instanceof Blob ? asset.file : await (await fetch(asset.uri)).blob();
      form.append('image', blob, fileName);
    } else {
      form.append(
        'image',
        {
          uri: asset.uri,
          name: fileName,
          type: asset.mimeType || guessImageType(fileName, asset.uri),
        } as unknown as Blob,
      );
    }

    const response = await fetch(`${API_BASE}/uploads/image?kind=${encodeURIComponent(kind)}`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: form,
      signal: controller.signal,
    });

    const text = await response.text();
    let payload: Envelope<UploadedImage> | null = null;
    try { payload = text ? JSON.parse(text) as Envelope<UploadedImage> : null; } catch { payload = null; }

    if (response.status === 401) unauthorized?.();
    if (!response.ok || !payload?.success) {
      const fields: Record<string, string> = {};
      for (const error of payload?.errors || []) if (error.field) fields[error.field] = error.message;
      throw new ApiError(payload?.message || 'Could not upload the image. Please try again.', response.status, fields);
    }

    return payload.data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiError('The upload timed out. Please try again.', 0);
    }
    throw new ApiError('Unable to upload the image. Check your connection and try again.', 0);
  } finally {
    clearTimeout(timeout);
  }
}

async function request<T>(path: string, method = 'GET', body?: unknown, auth = true): Promise<Envelope<T>> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(token && auth ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
    const text = await response.text();
    let payload: Envelope<T> | null = null;
    try { payload = text ? JSON.parse(text) as Envelope<T> : null; } catch { payload = null; }
    if (response.status === 401 && auth) unauthorized?.();
    if (!response.ok || !payload?.success) {
      const fields: Record<string, string> = {};
      for (const error of payload?.errors || []) if (error.field) fields[error.field] = error.message;
      throw new ApiError(payload?.message || 'Something went wrong. Please try again.', response.status, fields);
    }
    return payload;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof Error && error.name === 'AbortError') throw new ApiError('The request timed out. Please try again.', 0);
    throw new ApiError('Unable to reach the server. Check your connection and try again.', 0);
  } finally {
    clearTimeout(timeout);
  }
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) => request<T>(path, 'POST', body),
  patch: <T>(path: string, body?: unknown) => request<T>(path, 'PATCH', body),
  delete: <T>(path: string, body?: unknown) => request<T>(path, 'DELETE', body),
  public: <T>(path: string, method = 'GET', body?: unknown) => request<T>(path, method, body, false),
};
