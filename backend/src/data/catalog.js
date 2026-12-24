// Base catalog configuration required by the apps. This is NOT demo data:
// categories and promotions are fixed platform settings that the apps read
// from the API. No users, creators, bookings or reviews are created here.

const CATEGORIES = [
  {
    _id: 'food',
    name: 'Food & Restaurant',
    shortName: 'Food',
    description: 'Food creators who make your menu irresistible.',
    icon: 'utensils',
    order: 1,
  },
  {
    _id: 'fashion',
    name: 'Fashion & Lifestyle',
    shortName: 'Fashion',
    description: 'Style storytellers who make your brand look aspirational.',
    icon: 'shirt',
    order: 2,
  },
  {
    _id: 'fitness',
    name: 'Fitness & Health',
    shortName: 'Fitness',
    description: 'Fitness voices that inspire trust and action.',
    icon: 'dumbbell',
    order: 3,
  },
  {
    _id: 'beauty',
    name: 'Beauty',
    shortName: 'Beauty',
    description: 'Beauty creators with high-trust, high-converting audiences.',
    icon: 'sparkles',
    order: 4,
  },
  {
    _id: 'electronics',
    name: 'Electronics',
    shortName: 'Tech',
    description: 'Tech reviewers who make product features simple.',
    icon: 'smartphone',
    order: 5,
  },
  {
    _id: 'travel',
    name: 'Travel',
    shortName: 'Travel',
    description: 'Local explorers who put your business on the map.',
    icon: 'plane',
    order: 6,
  },
  {
    _id: 'business',
    name: 'Business & Services',
    shortName: 'Business',
    description: 'Credible creators for services, stores and local brands.',
    icon: 'briefcase',
    order: 7,
  },
];

const PROMOTIONS = [
  {
    _id: 'reel',
    name: 'Shoot + Reel Post',
    subtitle: 'All included',
    description:
      'Creator shoots and edits a reel at your business, then posts it on Instagram and tags you.',
    duration: '3–4 hours',
    multiplier: 1,
    includes: [
      'Shoot at your business',
      'Reel editing',
      'Instagram post',
      'Your business tagged',
    ],
    active: true,
  },
];

const CATEGORY_IDS = CATEGORIES.map((category) => category._id);
const PROMOTION_IDS = PROMOTIONS.map((promotion) => promotion._id);

/** Finds an active promotion package by id (static config, no database seed). */
function findPromotion(id) {
  return PROMOTIONS.find((promotion) => promotion._id === id && promotion.active) || null;
}

module.exports = { CATEGORIES, CATEGORY_IDS, PROMOTIONS, PROMOTION_IDS, findPromotion };
