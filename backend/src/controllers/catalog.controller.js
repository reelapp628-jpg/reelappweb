/**
 * Public catalog endpoints: cities, stats, categories, promotions, influencer list/detail,
 * portfolio media (images + videos) and reviews.
 */
const Influencer = require('../models/Influencer');
const Review = require('../models/Review');
const Booking = require('../models/Booking');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { CATEGORIES, PROMOTIONS } = require('../data/catalog');
const { getPagination, buildMeta } = require('../utils/pagination');
const { toInfluencer, toCategory, toPromotion, toReview } = require('../utils/serializers');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Creators only appear in the customer app when an admin has activated them
// and the creator is currently accepting requests.
const PUBLIC_CREATOR_FILTER = { active: true, online: true };

// Cities are derived from the creator collection so only places with available creators are listed.
async function getAvailableCities() {
  const influencers = await Influencer.find(
    { ...PUBLIC_CREATOR_FILTER, city: { $exists: true, $nin: ['', null] } },
    { city: 1 },
  ).lean();

  const byCity = new Map();
  for (const influencer of influencers) {
    const name = String(influencer.city || '').trim();
    if (!name) continue;
    const key = name.toLowerCase();
    const existing = byCity.get(key);
    if (existing) existing.count += 1;
    else byCity.set(key, { name, count: 1 });
  }

  return [...byCity.values()].sort((a, b) => a.name.localeCompare(b.name));
}

const getCities = asyncHandler(async (_req, res) => {
  const cities = await getAvailableCities();
  res.json({
    success: true,
    data: { cities },
  });
});

const getStats = asyncHandler(async (_req, res) => {
  const [creators, businesses, completedCampaigns, categories, ratingRows, availableCities] =
    await Promise.all([
      Influencer.countDocuments(PUBLIC_CREATOR_FILTER),
      User.countDocuments({ role: 'business' }),
      Booking.countDocuments({ status: 'completed' }),
      CATEGORIES.length,
      Influencer.aggregate([
        { $match: { reviews: { $gt: 0 } } },
        { $group: { _id: null, rating: { $avg: '$rating' }, reviews: { $sum: '$reviews' } } },
      ]),
      getAvailableCities(),
    ]);

  res.json({
    success: true,
    data: {
      creators,
      businesses,
      completedCampaigns,
      categories,
      cities: availableCities.length,
      avgRating: ratingRows[0] ? Math.round(ratingRows[0].rating * 10) / 10 : 0,
      reviews: ratingRows[0] ? ratingRows[0].reviews : 0,
    },
  });
});

const getCategories = asyncHandler(async (_req, res) => {
  const categories = [...CATEGORIES].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
  res.json({ success: true, data: categories.map(toCategory) });
});

const getPromotions = asyncHandler(async (_req, res) => {
  const promotions = PROMOTIONS.filter((promotion) => promotion.active);
  res.json({ success: true, data: promotions.map(toPromotion) });
});

const getInfluencers = asyncHandler(async (req, res) => {
  const {
    search = '',
    category = 'all',
    city = 'All',
    gender = 'All',
    rating,
    price,
    minPrice,
    maxPrice,
    sort = 'popular',
  } = req.query;

  const { page, limit, skip } = getPagination(req.query, { limit: 20, maxLimit: 50 });
  const filter = { ...PUBLIC_CREATOR_FILTER };

  const query = String(search).trim();
  if (query) {
    const pattern = new RegExp(escapeRegex(query), 'i');
    filter.$or = [{ name: pattern }, { handle: pattern }, { city: pattern }];
  }

  if (city && city !== 'All') {
    filter.city = new RegExp(`^${escapeRegex(String(city))}$`, 'i');
  }

  if (category && category !== 'all') {
    filter.categoryIds = String(category);
  }

  if (gender && gender !== 'All') {
    filter.gender = String(gender);
  }

  if (rating !== undefined && rating !== '' && !Number.isNaN(Number(rating))) {
    filter.rating = { $gte: Number(rating) };
  }

  if (price === 'under1500') filter.price = { $lt: 1500 };
  if (price === '1500to2500') filter.price = { $gte: 1500, $lte: 2500 };
  if (price === 'above2500') filter.price = { $gt: 2500 };

  if (minPrice !== undefined || maxPrice !== undefined) {
    const range = {};
    const min = Number(minPrice);
    const max = Number(maxPrice);
    if (minPrice !== undefined && minPrice !== '' && Number.isFinite(min)) range.$gte = min;
    if (maxPrice !== undefined && maxPrice !== '' && Number.isFinite(max)) range.$lte = max;
    if (Object.keys(range).length > 0) filter.price = range;
  }

  const sortMap = {
    popular: { popularity: -1, rating: -1 },
    priceLow: { price: 1, popularity: -1 },
    priceHigh: { price: -1, popularity: -1 },
    followers: { followersCount: -1, popularity: -1 },
    // Top-rated first: highest rating, then most reviewed, then most popular
    // so brand-new unrated creators still have a stable deterministic order.
    rating: { rating: -1, reviews: -1, popularity: -1 },
    newest: { createdAt: -1 },
  };

  const [total, influencers] = await Promise.all([
    Influencer.countDocuments(filter),
    Influencer.find(filter)
      .sort(sortMap[sort] || sortMap.popular)
      .skip(skip)
      .limit(limit),
  ]);

  res.json({
    success: true,
    data: influencers.map(toInfluencer),
    meta: buildMeta(total, page, limit),
  });
});

const getInfluencer = asyncHandler(async (req, res) => {
  const influencer = await Influencer.findOne({ _id: req.params.id, ...PUBLIC_CREATOR_FILTER });
  if (!influencer) {
    throw new ApiError(404, 'Creator not found.');
  }

  const categories = CATEGORIES.filter((category) => influencer.categoryIds.includes(category._id));
  res.json({
    success: true,
    data: {
      ...toInfluencer(influencer),
      categories: categories.map(toCategory),
    },
  });
});

const getInfluencerPortfolio = asyncHandler(async (req, res) => {
  const influencer = await Influencer.findOne({ _id: req.params.id, ...PUBLIC_CREATOR_FILTER });
  if (!influencer) {
    throw new ApiError(404, 'Creator not found.');
  }

  res.json({
    success: true,
    data: {
      influencerId: influencer._id,
      portfolio: toInfluencer(influencer).portfolio,
    },
  });
});

const getInfluencerReviews = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, { limit: 10, maxLimit: 50 });
  const influencer = await Influencer.findOne({ _id: req.params.id, ...PUBLIC_CREATOR_FILTER }).select('_id');
  if (!influencer) {
    throw new ApiError(404, 'Creator not found.');
  }
  const filter = { influencer: req.params.id };

  const [total, reviews] = await Promise.all([
    Review.countDocuments(filter),
    Review.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
  ]);

  res.json({
    success: true,
    data: reviews.map(toReview),
    meta: buildMeta(total, page, limit),
  });
});

const createInfluencerReview = asyncHandler(async (req, res) => {
  // A completed customer must still be able to review a creator who has since
  // gone offline or hidden their public profile.
  const influencer = await Influencer.findById(req.params.id);
  if (!influencer) {
    throw new ApiError(404, 'Creator not found.');
  }

  const booking = await Booking.findOne({
    code: req.body.bookingId,
    user: req.user._id,
    influencer: influencer._id,
  });
  if (!booking) throw new ApiError(404, 'Completed booking not found.');
  if (booking.status !== 'completed') {
    throw new ApiError(400, 'You can review this creator after the booking is completed.');
  }

  const existingReview = await Review.findOne({ bookingCode: booking.code });
  if (existingReview) {
    if (String(existingReview.user) !== String(req.user._id)) {
      throw new ApiError(409, 'This booking has already been reviewed.');
    }
    return res.json({
      success: true,
      message: 'Review already submitted.',
      data: toReview(existingReview),
    });
  }

  let review;
  try {
    review = await Review.create({
      influencer: influencer._id,
      user: req.user._id,
      bookingCode: booking.code,
      name: req.user.name,
      businessName: booking.businessName || req.user.businessName,
      rating: req.body.rating,
      text: req.body.text,
      date: 'Just now',
    });
  } catch (error) {
    // Make retries safe if two requests race on the unique booking index.
    if (error.code === 11000) {
      const racedReview = await Review.findOne({ bookingCode: booking.code });
      if (racedReview && String(racedReview.user) === String(req.user._id)) {
        return res.json({
          success: true,
          message: 'Review already submitted.',
          data: toReview(racedReview),
        });
      }
      throw new ApiError(409, 'This booking has already been reviewed.');
    }
    throw error;
  }

  await Influencer.updateOne({ _id: influencer._id }, [
    {
      $set: {
        rating: {
          $round: [
            {
              $divide: [
                {
                  $add: [
                    {
                      $multiply: [
                        { $ifNull: ['$rating', 0] },
                        { $ifNull: ['$reviews', 0] },
                      ],
                    },
                    review.rating,
                  ],
                },
                { $add: [{ $ifNull: ['$reviews', 0] }, 1] },
              ],
            },
            1,
          ],
        },
        reviews: { $add: [{ $ifNull: ['$reviews', 0] }, 1] },
      },
    },
  ]);

  res.status(201).json({ success: true, data: toReview(review) });
});

module.exports = {
  getCities,
  getStats,
  getCategories,
  getPromotions,
  getInfluencers,
  getInfluencer,
  getInfluencerPortfolio,
  getInfluencerReviews,
  createInfluencerReview,
};
