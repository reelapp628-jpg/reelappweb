/**
 * Cloudinary helpers for user-uploaded media.
 *
 * - Images (avatar, cover, portfolio photos) and portfolio videos are uploaded
 *   from the backend so the API secret never ships inside the mobile apps.
 * - Videos are stored with resource_type "video" and get a first-frame poster
 *   URL (f_jpg,so_0) that the apps can show in grids before playback.
 * - Only assets inside this app's Cloudinary cloud + root folder can be
 *   deleted. External URLs and legacy relative paths are left untouched.
 */
const { v2: cloudinary } = require('cloudinary');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');

const config = env.cloudinary;
const rootFolder = config.folder;

// Allowed `kind` query values per media type. Unknown kinds fall back safely.
const UPLOAD_KINDS = ['avatar', 'cover', 'portfolio', 'general'];
const VIDEO_KINDS = ['portfolio', 'general'];
const RESOURCE_TYPES = ['image', 'video'];

/** True only when all three Cloudinary credentials are present in .env. */
function isCloudinaryConfigured() {
  return Boolean(config.cloudName && config.apiKey && config.apiSecret);
}

// Tracks the last configured cloud so we only call cloudinary.config() again
// when credentials actually change (matters during hot reloads).
let configuredKey = null;

/** Returns the configured Cloudinary SDK client or throws a clear 503. */
function client() {
  if (!isCloudinaryConfigured()) {
    throw new ApiError(
      503,
      'Image and video uploads are not configured yet. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET to backend/.env.',
    );
  }

  const key = `${config.cloudName}:${config.apiKey}`;
  if (configuredKey !== key) {
    cloudinary.config({
      cloud_name: config.cloudName,
      api_key: config.apiKey,
      api_secret: config.apiSecret,
      secure: true,
    });
    configuredKey = key;
  }

  return cloudinary;
}

/** Falls back to "image" for any unknown resource type. */
function normalizeResourceType(resourceType) {
  return RESOURCE_TYPES.includes(resourceType) ? resourceType : 'image';
}

/** Picks a safe folder kind for the given media type. */
function normalizeKind(kind, resourceType = 'image') {
  const allowed = normalizeResourceType(resourceType) === 'video' ? VIDEO_KINDS : UPLOAD_KINDS;
  if (allowed.includes(kind)) return kind;
  return normalizeResourceType(resourceType) === 'video' ? 'portfolio' : 'general';
}

/** Cloudinary folder path, e.g. "creatorbook/portfolio". */
function folderFor(kind, resourceType = 'image') {
  return `${rootFolder}/${normalizeKind(kind, resourceType)}`;
}

/**
 * First-frame poster image for a Cloudinary video (used in portfolio grids).
 * `f_jpg` forces an actual JPEG frame: without it Cloudinary can keep serving
 * the original video file even when the URL ends in .jpg.
 */
function videoPosterUrl(publicId) {
  return `https://res.cloudinary.com/${config.cloudName}/video/upload/f_jpg,so_0/${publicId}.jpg`;
}

/**
 * Uploads an in-memory buffer (from multer) to Cloudinary as an image or video.
 * Returns the delivery URL plus, for videos, a generated poster image URL.
 */
function uploadBuffer(buffer, { kind = 'general', resourceType = 'image' } = {}) {
  const api = client();
  const safeType = normalizeResourceType(resourceType);
  const safeKind = normalizeKind(kind, safeType);
  const folder = folderFor(safeKind, safeType);

  logger.info(`Cloudinary ${safeType} upload started (folder: ${folder}, bytes: ${buffer.length})`);

  return new Promise((resolve, reject) => {
    const stream = api.uploader.upload_stream(
      {
        folder,
        resource_type: safeType,
        unique_filename: true,
        overwrite: false,
        // Videos are larger and slower to process than images, so give
        // Cloudinary more time before the SDK times out.
        ...(safeType === 'video' ? { timeout: 180000 } : {}),
      },
      (error, result) => {
        if (error || !result) {
          logger.error(
            `Cloudinary ${safeType} upload failed: ${error?.message || 'no result returned'}`,
          );
          reject(
            new ApiError(
              502,
              safeType === 'video'
                ? 'Video upload failed. Please try again.'
                : 'Image upload failed. Please try again.',
            ),
          );
          return;
        }

        const payload = {
          url: result.secure_url,
          publicId: result.public_id,
          width: result.width,
          height: result.height,
          format: result.format,
          bytes: result.bytes,
          kind: safeKind,
          type: safeType,
        };

        // Videos also get duration + a poster frame URL for thumbnails.
        if (safeType === 'video') {
          payload.duration = typeof result.duration === 'number' ? result.duration : null;
          payload.thumbnailUrl = videoPosterUrl(result.public_id);
        }

        logger.ok(`Cloudinary ${safeType} uploaded: ${result.public_id} (${result.bytes} bytes)`);
        resolve(payload);
      },
    );

    // Push the buffer into the upload stream and close it.
    stream.end(buffer);
  });
}

/**
 * Extracts the Cloudinary public id and resource type from an upload URL, but
 * only when the URL belongs to this app's Cloudinary cloud and folder. Returns
 * null otherwise, so external URLs and legacy relative paths are never
 * touched.
 */
function extractManagedAsset(value) {
  if (!value || typeof value !== 'string') return null;
  if (!isCloudinaryConfigured()) return null;

  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  if (url.hostname !== 'res.cloudinary.com') return null;

  // Expected path: /<cloud>/<image|video>/upload/[v123]/<folder>/.../file.ext
  const segments = url.pathname.split('/').filter(Boolean);
  if (segments[0] !== config.cloudName) return null;

  const resourceType = segments[1];
  if (!RESOURCE_TYPES.includes(resourceType) || segments[2] !== 'upload') return null;

  const rest = segments.slice(3);
  const marker = `${rootFolder}/`;
  let start = rest.findIndex((segment) => segment.startsWith(marker) || segment === rootFolder);
  if (start === -1) return null;

  // Drop a leading version segment (v1234567890) if present before the folder.
  if (start > 0 && /^v\d+$/.test(rest[start - 1])) start -= 1;

  // Ignore transformation/version segments and strip the file extension to
  // recover the public id Cloudinary expects for destroy().
  const relevant = rest.slice(start).filter((segment) => !/^v\d+$/.test(segment));
  if (relevant.length === 0) return null;

  const last = relevant[relevant.length - 1];
  const dot = last.lastIndexOf('.');
  if (dot > 0) relevant[relevant.length - 1] = last.slice(0, dot);

  const publicId = relevant.join('/');
  if (!publicId.startsWith(marker)) return null;
  return { publicId, resourceType };
}

/** Convenience wrapper returning only the public id (or null). */
function extractManagedPublicId(value) {
  return extractManagedAsset(value)?.publicId || null;
}

/**
 * Deletes one asset from Cloudinary. Only assets under this app's root folder
 * are allowed; anything else is rejected with 403. Returns true if deleted.
 */
async function destroyAsset(publicId, resourceType = 'image') {
  const normalized = String(publicId || '').replace(/^\/+/, '');
  if (!normalized.startsWith(`${rootFolder}/`)) {
    throw new ApiError(403, 'You can only delete media uploaded to this app.');
  }
  const safeType = normalizeResourceType(resourceType);
  if (!isCloudinaryConfigured()) return false;

  const api = client();
  try {
    const result = await api.uploader.destroy(normalized, {
      resource_type: safeType,
      invalidate: true,
    });
    const deleted = result.result === 'ok';
    if (deleted) {
      logger.ok(`Cloudinary ${safeType} deleted: ${normalized}`);
    } else {
      logger.warn(`Cloudinary ${safeType} not deleted (${result.result}): ${normalized}`);
    }
    return deleted;
  } catch (error) {
    logger.error(`Cloudinary ${safeType} delete failed: ${error.message}`);
    return false;
  }
}

/**
 * Best-effort cleanup for replaced/removed images and videos. Never throws, so
 * a Cloudinary hiccup can't fail a profile update or account deletion.
 * Handles both image and video assets using the resource type found in the URL.
 */
async function deleteCloudinaryUrls(values) {
  if (!isCloudinaryConfigured()) return 0;
  const list = Array.isArray(values) ? values : [values];
  const seen = new Set();
  const assets = [];

  // De-duplicate URLs and keep only assets that belong to this app.
  for (const value of list) {
    const asset = extractManagedAsset(value);
    if (!asset) continue;
    const key = `${asset.resourceType}:${asset.publicId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    assets.push(asset);
  }
  if (assets.length === 0) return 0;

  const results = await Promise.allSettled(
    assets.map((asset) =>
      client().uploader.destroy(asset.publicId, {
        resource_type: asset.resourceType,
        invalidate: true,
      }),
    ),
  );
  const removed = results.filter(
    (item) => item.status === 'fulfilled' && item.value?.result === 'ok',
  ).length;
  logger.info(`Cloudinary cleanup: removed ${removed}/${assets.length} asset(s)`);
  return removed;
}

module.exports = {
  UPLOAD_KINDS,
  VIDEO_KINDS,
  isCloudinaryConfigured,
  folderFor,
  uploadBuffer,
  extractManagedAsset,
  extractManagedPublicId,
  destroyAsset,
  deleteCloudinaryUrls,
};
