/**
 * Upload routes (all require a logged-in user).
 *
 *   POST   /api/v1/uploads/image?kind=avatar|cover|portfolio|general
 *   POST   /api/v1/uploads/video?kind=portfolio|general
 *   DELETE /api/v1/uploads/media   (alias: DELETE /api/v1/uploads/image)
 *
 * Files are kept in memory by multer (never written to disk) and streamed
 * straight to Cloudinary by the controller.
 */
const express = require('express');
const rateLimit = require('express-rate-limit');
const multer = require('multer');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const {
  uploadImageQuerySchema,
  uploadVideoQuerySchema,
  deleteMediaSchema,
} = require('../validators/common.validator');
const ApiError = require('../utils/ApiError');
const {
  uploadImage,
  uploadVideo,
  deleteMedia,
} = require('../controllers/upload.controller');

const router = express.Router();

// Size limits per media type.
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_VIDEO_BYTES = 10 * 1024 * 1024; // 10 MB

// MIME types accepted from mobile galleries and web file pickers.
const ALLOWED_IMAGE_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
  'image/heic',
  'image/heif',
]);

const ALLOWED_VIDEO_MIME = new Set([
  'video/mp4',
  'video/quicktime', // .mov (iPhone recordings)
  'video/x-m4v',
  'video/webm',
  'video/3gpp',
  'video/3gpp2',
]);

/**
 * Builds a multer instance that buffers one file in memory and rejects
 * disallowed MIME types with 415.
 */
function createUploader({ maxBytes, allowedMime, invalidTypeMessage }) {
  return multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxBytes, files: 1, fields: 4 },
    fileFilter(_req, file, callback) {
      if (!allowedMime.has(String(file.mimetype || '').toLowerCase())) {
        callback(new ApiError(415, invalidTypeMessage));
        return;
      }
      callback(null, true);
    },
  });
}

// Image uploader: JPEG/PNG/WebP/GIF/AVIF/HEIC up to 5 MB.
const imageUploader = createUploader({
  maxBytes: MAX_IMAGE_BYTES,
  allowedMime: ALLOWED_IMAGE_MIME,
  invalidTypeMessage: 'Only JPEG, PNG, WebP, GIF, AVIF or HEIC images are allowed.',
});

// Video uploader: MP4/MOV/M4V/WebM/3GP up to 10 MB.
const videoUploader = createUploader({
  maxBytes: MAX_VIDEO_BYTES,
  allowedMime: ALLOWED_VIDEO_MIME,
  invalidTypeMessage: 'Only MP4, MOV, M4V, WebM or 3GP videos are allowed.',
});

/**
 * Wraps multer.single(field) so its errors become clean ApiErrors:
 *   LIMIT_FILE_SIZE -> 413 (too large)
 *   other multer errors -> 400 (wrong field / malformed request)
 */
function singleFile(uploader, field, { tooLargeMessage, invalidMessage }) {
  return (req, res, next) => {
    uploader.single(field)(req, res, (error) => {
      if (!error) {
        next();
        return;
      }
      if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
          next(new ApiError(413, tooLargeMessage));
          return;
        }
        next(new ApiError(400, invalidMessage));
        return;
      }
      next(error);
    });
  };
}

// Expect multipart field "image" for photos.
const singleImage = singleFile(imageUploader, 'image', {
  tooLargeMessage: 'Image is too large. Maximum size is 5 MB.',
  invalidMessage: 'Could not read the uploaded image. Send one file in the "image" field.',
});

// Expect multipart field "video" for videos.
const singleVideo = singleFile(videoUploader, 'video', {
  tooLargeMessage: 'Video is too large. Maximum size is 10 MB.',
  invalidMessage: 'Could not read the uploaded video. Send one file in the "video" field.',
});

// Basic abuse protection: 60 uploads per IP every 15 minutes.
const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many uploads. Please try again in a few minutes.' },
});

// Every route below needs a valid JWT.
router.use(protect);

// Upload endpoints: rate limit -> query validation -> multer validation -> controller -> Cloudinary.
router.post(
  '/image',
  uploadLimiter,
  validate(uploadImageQuerySchema, 'query'),
  singleImage,
  uploadImage,
);
router.post(
  '/video',
  uploadLimiter,
  validate(uploadVideoQuerySchema, 'query'),
  singleVideo,
  uploadVideo,
);

// Delete endpoints: /media is the generic name (image or video), /image kept
// as an alias for older clients.
router.delete('/image', validate(deleteMediaSchema), deleteMedia);
router.delete('/media', validate(deleteMediaSchema), deleteMedia);

module.exports = router;
