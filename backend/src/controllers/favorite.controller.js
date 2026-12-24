/**
 * Favourite creators endpoints: list, add and remove favourites.
 */
const Influencer = require('../models/Influencer');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { toInfluencer } = require('../utils/serializers');

const listFavorites = asyncHandler(async (req, res) => {
  const ids = req.user.favorites || [];
  const influencers = await Influencer.find({ _id: { $in: ids }, active: true, online: true });
  const byId = new Map(influencers.map((item) => [String(item._id), item]));
  const ordered = ids.map((id) => byId.get(String(id))).filter(Boolean);

  res.json({
    success: true,
    data: {
      ids: ordered.map((item) => String(item._id)),
      influencers: ordered.map(toInfluencer),
    },
  });
});

const addFavorite = asyncHandler(async (req, res) => {
  const influencer = await Influencer.findOne({ _id: req.params.influencerId, active: true, online: true });
  if (!influencer) {
    throw new ApiError(404, 'Creator not found.');
  }

  if (!req.user.favorites.map(String).includes(String(influencer._id))) {
    req.user.favorites.push(String(influencer._id));
    await req.user.save();
  }

  res.status(201).json({
    success: true,
    message: 'Added to favourites',
    data: { ids: req.user.favorites.map(String), influencer: toInfluencer(influencer) },
  });
});

const removeFavorite = asyncHandler(async (req, res) => {
  req.user.favorites = req.user.favorites.filter(
    (id) => String(id) !== String(req.params.influencerId),
  );
  await req.user.save();

  res.json({
    success: true,
    message: 'Removed from favourites',
    data: { ids: req.user.favorites.map(String) },
  });
});

module.exports = { listFavorites, addFavorite, removeFavorite };
