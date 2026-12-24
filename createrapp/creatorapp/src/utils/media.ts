/**
 * Portfolio media helpers: detect video URLs and derive Cloudinary poster thumbnails.
 */
const VIDEO_EXTENSION = /\.(mp4|mov|m4v|webm|3gp|3g2|mkv|avi|m3u8)$/i;
const CLOUDINARY_VIDEO_PATH = /res\.cloudinary\.com\/[^/]+\/video\/upload\//i;

/** True when the URL points to a video (Cloudinary video asset or video file link). */
export function isVideoUrl(value?: string | null): boolean {
  if (!value) return false;
  const clean = value.split('?')[0].split('#')[0];
  return CLOUDINARY_VIDEO_PATH.test(clean) || VIDEO_EXTENSION.test(clean);
}

/**
 * Returns a still-image poster for a video URL when one can be derived
 * (Cloudinary videos get a first-frame thumbnail). Returns null for external
 * video links, where no poster is available.
 */
export function videoThumbnailUrl(value?: string | null): string | null {
  if (!value || !isVideoUrl(value)) return null;
  const clean = value.split('?')[0].split('#')[0];
  if (!CLOUDINARY_VIDEO_PATH.test(clean)) return null;

  // Already an image-style Cloudinary URL (e.g. a saved poster) — use as-is.
  if (/\.(jpe?g|png|webp)$/i.test(clean)) return clean;

  // Both `f_jpg` (force a JPEG) and `so_0` (first frame) are needed: without
  // `f_jpg` some Cloudinary accounts keep serving the original video file even
  // though the URL ends in .jpg.
  const withOffset = clean.replace(/(\/video\/upload\/)(?:so_\d+\/)?/i, '$1f_jpg,so_0/');
  if (VIDEO_EXTENSION.test(withOffset)) {
    return withOffset.replace(VIDEO_EXTENSION, '.jpg');
  }
  return `${withOffset}.jpg`;
}

/** Grid/thumbnail URL for a portfolio entry (poster for videos, URL for images). */
export function portfolioThumbnailUrl(value?: string | null): string | null {
  if (!value) return null;
  if (!isVideoUrl(value)) return value;
  return videoThumbnailUrl(value);
}
