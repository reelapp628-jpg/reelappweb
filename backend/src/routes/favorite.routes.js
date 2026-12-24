/**
 * Favourite routes (/api/v1/favorites).
 */
const express = require('express');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { influencerIdParamSchema } = require('../validators/common.validator');
const {
  listFavorites,
  addFavorite,
  removeFavorite,
} = require('../controllers/favorite.controller');

const router = express.Router();

router.use(protect);
router.get('/', listFavorites);
router.post('/:influencerId', validate(influencerIdParamSchema, 'params'), addFavorite);
router.delete('/:influencerId', validate(influencerIdParamSchema, 'params'), removeFavorite);

module.exports = router;
