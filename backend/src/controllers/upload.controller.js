/**
 * Upload handlers:
 *   - uploadImage  -> POST /api/v1/uploads/image (field "image")
 *   - uploadVideo  -> POST /api/v1/uploads/video (field "video")
 *   - deleteMedia  -> DELETE /api/v1/uploads/media (alias /uploads/image)
 *
 * Multer (see upload.routes.js) has already validated type + size and placed
 * the file in memory as req.file.buffer before these handlers run.
 */
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');
const {
  UPLOAD_KINDS,
  VIDEO_KINDS,
  isCloudinaryConfigured,
  uploadBuffer,
  extractManagedAsset,
  destroyAsset,
} = require('../services/cloudinary.service');

// POST /uploads/image?kind=avatar|cover|portfolio|general
const uploadImage = asyncHandler(async (req, res) => {
  // Defensive check: multer should always provide the file buffer here.
  if (!req.file || !req.file.buffer) {
    throw new ApiError(400, 'Choose an image file to upload.');
  }

  // Without Cloudinary keys we can't store anything — tell the client clearly.
  if (!isCloudinaryConfigured()) {
    logger.warn('Image upload rejected: Cloudinary is not configured');
    throw new ApiError(
      503,
      'Image uploads are not configured yet. Add your Cloudinary credentials to backend/.env.',
    );
  }

  // Only allow known folders; default to "general".
  const kind = UPLOAD_KINDS.includes(req.query.kind) ? req.query.kind : 'general';
  const uploaded = await uploadBuffer(req.file.buffer, { kind, resourceType: 'image' });
  logger.ok(`Image upload complete (${kind}): ${uploaded.publicId}`);

  res.status(201).json({
    success: true,
    message: 'Image uploaded',
    data: uploaded,
  });
});

// POST /uploads/video?kind=portfolio|general
const uploadVideo = asyncHandler(async (req, res) => {
  if (!req.file || !req.file.buffer) {
    throw new ApiError(400, 'Choose a video file to upload.');
  }

  if (!isCloudinaryConfigured()) {
    logger.warn('Video upload rejected: Cloudinary is not configured');
    throw new ApiError(
      503,
      'Video uploads are not configured yet. Add your Cloudinary credentials to backend/.env.',
    );
  }

  // Portfolio is the default video folder so creator work samples land in the
  // right place even when the client forgets the query param.
  const kind = VIDEO_KINDS.includes(req.query.kind) ? req.query.kind : 'portfolio';
  const uploaded = await uploadBuffer(req.file.buffer, { kind, resourceType: 'video' });
  logger.ok(`Video upload complete (${kind}): ${uploaded.publicId}`);

  res.status(201).json({
    success: true,
    message: 'Video uploaded',
    data: uploaded,
  });
});

// DELETE /uploads/media  body: { publicId, type? } or { url }
const deleteMedia = asyncHandler(async (req, res) => {
  const source = req.body.publicId || req.body.url || '';
  if (!source) {
    throw new ApiError(422, 'Provide the publicId or url of the media to delete.');
  }

  let publicId = '';
  let resourceType = 'image';

  if (req.body.publicId) {
    // Direct public id: caller may say it is a video via type/resourceType.
    publicId = String(req.body.publicId).replace(/^\/+/, '');
    resourceType = req.body.type === 'video' || req.body.resourceType === 'video' ? 'video' : 'image';
  } else {
    // URL: derive public id + resource type, only if it belongs to this app.
    const asset = extractManagedAsset(source);
    if (asset) {
      publicId = asset.publicId;
      resourceType = asset.resourceType;
    }
  }

  if (!publicId) {
    throw new ApiError(403, 'You can only delete media uploaded to this app.');
  }

  const deleted = await destroyAsset(publicId, resourceType);
  const label = resourceType === 'video' ? 'Video' : 'Image';
  logger.info(`${label} delete request (${publicId}): ${deleted ? 'deleted' : 'already removed'}`);

  res.json({
    success: true,
    message: deleted ? `${label} deleted` : `${label} was already removed`,
    data: { publicId, resourceType, deleted },
  });
});

module.exports = { uploadImage, uploadVideo, deleteMedia };
