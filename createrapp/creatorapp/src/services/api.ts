/**
 * API client: base URL resolution, JWT requests, error handling, media URLs and image/video upload helpers.
 */
import Constants from 'expo-constants';
import { Platform } from 'react-native';

function resolveOrigin() {
  const explicit = process.env.EXPO_PUBLIC_API_URL;
  if (explicit) return explicit.replace(/\/+$/, '');

  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri && Platform.OS !== 'web') {
    const host = hostUri.split(':')[0];
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return `http://${host}:5000`;
    }
  }

  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.hostname) {
    return `${window.location.protocol}//${window.location.hostname}:5000`;
  }

  if (Platform.OS === 'android') return 'http://10.0.2.2:5000';
  return 'http://localhost:5000';
}

export const API_ORIGIN = resolveOrigin();
export const API_BASE = `${API_ORIGIN}/api/v1`;

export function mediaUrl(path?: string | null): string {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) {
    // The API may serialize upload URLs with its own origin (localhost when
    // running locally). Rewrite those so devices on the LAN can load them.
    try {
      const url = new URL(path);
      if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
        const origin = new URL(API_ORIGIN);
        url.protocol = origin.protocol;
        url.hostname = origin.hostname;
        url.port = origin.port;
        return url.toString();
      }
    } catch {
      // Not a valid absolute URL; fall through.
    }
    return path;
  }
  return `${API_ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`;
}

let authToken: string | null = null;
let unauthorizedHandler: (() => void) | null = null;
const DEFAULT_TIMEOUT = 20000;

export function setAuthToken(token: string | null) {
  authToken = token;
}

export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler;
}

export class ApiError extends Error {
  status: number;
  fields: Record<string, string>;

  constructor(message: string, status = 500, fields: Record<string, string> = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields;
  }
}

interface Envelope<T> {
  success: boolean;
  data: T;
  message?: string;
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
    pages?: number;
    unreadCount?: number;
  };
  errors?: { field: string; message: string }[];
}

export type UploadKind = 'avatar' | 'cover' | 'portfolio' | 'general';

export type UploadedImage = {
  url: string;
  publicId: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
  kind: UploadKind;
  type?: 'image' | 'video';
  duration?: number | null;
  thumbnailUrl?: string | null;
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

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  timeout?: number;
  auth?: boolean;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<Envelope<T>> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeout ?? DEFAULT_TIMEOUT);

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      method: options.method || 'GET',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(authToken && options.auth !== false ? { Authorization: `Bearer ${authToken}` } : {}),
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: controller.signal,
    });

    const text = await response.text();
    let payload: Envelope<T> | null = null;
    try {
      payload = text ? (JSON.parse(text) as Envelope<T>) : null;
    } catch {
      payload = null;
    }

    if (response.status === 401) {
      unauthorizedHandler?.();
    }

    if (!response.ok || !payload?.success) {
      const fields: Record<string, string> = {};
      for (const item of payload?.errors || []) {
        if (item?.field) fields[item.field] = item.message;
      }
      throw new ApiError(
        payload?.message ||
          (response.status === 401
            ? 'Session expired. Please log in again.'
            : 'Something went wrong. Please try again.'),
        response.status,
        fields,
      );
    }

    return payload;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiError('The request timed out. Please try again.');
    }
    throw new ApiError('Unable to reach the server. Check your connection and try again.', 0);
  } finally {
    clearTimeout(timeout);
  }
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
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      },
      body: form,
      signal: controller.signal,
    });

    const text = await response.text();
    let payload: Envelope<UploadedImage> | null = null;
    try {
      payload = text ? (JSON.parse(text) as Envelope<UploadedImage>) : null;
    } catch {
      payload = null;
    }

    if (response.status === 401) {
      unauthorizedHandler?.();
    }

    if (!response.ok || !payload?.success) {
      throw new ApiError(
        payload?.message || 'Could not upload the image. Please try again.',
        response.status,
      );
    }

    return payload.data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiError('The upload timed out. Please try again.');
    }
    throw new ApiError('Unable to upload the image. Check your connection and try again.', 0);
  } finally {
    clearTimeout(timeout);
  }
}

function guessVideoType(name: string, uri: string) {
  const source = `${name} ${uri}`.toLowerCase();
  if (source.includes('.mov') || source.includes('.qt')) return 'video/quicktime';
  if (source.includes('.webm')) return 'video/webm';
  if (source.includes('.m4v')) return 'video/x-m4v';
  if (source.includes('.3gp')) return 'video/3gpp';
  return 'video/mp4';
}

export async function uploadVideo(
  asset: PickedImage,
  kind: UploadKind = 'portfolio',
): Promise<UploadedImage> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 180000);

  try {
    const fallbackName = `reel-${Date.now()}.mp4`;
    const fileName = asset.fileName || fallbackName;
    const form = new FormData();

    if (Platform.OS === 'web') {
      const blob =
        asset.file instanceof Blob ? asset.file : await (await fetch(asset.uri)).blob();
      form.append('video', blob, fileName);
    } else {
      form.append(
        'video',
        {
          uri: asset.uri,
          name: fileName,
          type: asset.mimeType || guessVideoType(fileName, asset.uri),
        } as unknown as Blob,
      );
    }

    const response = await fetch(`${API_BASE}/uploads/video?kind=${encodeURIComponent(kind)}`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      },
      body: form,
      signal: controller.signal,
    });

    const text = await response.text();
    let payload: Envelope<UploadedImage> | null = null;
    try {
      payload = text ? (JSON.parse(text) as Envelope<UploadedImage>) : null;
    } catch {
      payload = null;
    }

    if (response.status === 401) {
      unauthorizedHandler?.();
    }

    if (!response.ok || !payload?.success) {
      throw new ApiError(
        payload?.message || 'Could not upload the video. Please try again.',
        response.status,
      );
    }

    return payload.data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiError('The video upload timed out. Please try again.');
    }
    throw new ApiError('Unable to upload the video. Check your connection and try again.', 0);
  } finally {
    clearTimeout(timeout);
  }
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body }),
  patch: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PATCH', body }),
  put: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PUT', body }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
  public: <T>(path: string, options: Omit<RequestOptions, 'auth'> = {}) =>
    request<T>(path, { ...options, auth: false }),
};

export type ApiEnvelope<T> = Envelope<T>;
