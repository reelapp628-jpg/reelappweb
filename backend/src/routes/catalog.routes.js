/**
 * Public catalog routes (/api/v1): cities, stats, categories, promotions, influencers,
 * portfolio and reviews.
 */
const express = require('express');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { createReviewSchema } = require('../validators/review.validator');
const {
  influencersQuerySchema,
  reviewsQuerySchema,
  influencerParamSchema,
} = require('../validators/common.validator');
const {
  getCities,
  getStats,
  getCategories,
  getPromotions,
  getInfluencers,
  getInfluencer,
  getInfluencerPortfolio,
  getInfluencerReviews,
  createInfluencerReview,
} = require('../controllers/catalog.controller');

const router = express.Router();

router.get('/cities', getCities);
router.get('/stats', getStats);
router.get('/categories', getCategories);
router.get('/promotions', getPromotions);

router.get('/influencers', validate(influencersQuerySchema, 'query'), getInfluencers);
router.get(
  '/influencers/:id/portfolio',
  validate(influencerParamSchema, 'params'),
  getInfluencerPortfolio,
);
router.get(
  '/influencers/:id/reviews',
  validate(influencerParamSchema, 'params'),
  validate(reviewsQuerySchema, 'query'),
  getInfluencerReviews,
);
router.post(
  '/influencers/:id/reviews',
  protect,
  validate(influencerParamSchema, 'params'),
  validate(createReviewSchema),
  createInfluencerReview,
);
router.get('/influencers/:id', validate(influencerParamSchema, 'params'), getInfluencer);

module.exports = router;
