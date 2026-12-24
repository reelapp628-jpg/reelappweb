/**
 * Authentication + authorization middleware.
 *
 * - signToken: creates the JWT stored by the apps after login/signup.
 * - protect: verifies the "Authorization: Bearer <token>" header and loads the
 *   matching User into req.user.
 * - protectCreator: additionally ensures the user is a creator with a linked
 *   Influencer profile and loads it into req.influencer.
 */
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

/** Signs a JWT whose subject is the user's MongoDB id. */
function signToken(user) {
  return jwt.sign({ sub: String(user._id) }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

// Requires a valid JWT; attaches req.user and req.userId.
const protect = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    throw new ApiError(401, 'Authentication required. Please log in.');
  }

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new ApiError(401, 'Session expired. Please log in again.');
    }
    throw new ApiError(401, 'Invalid authentication token.');
  }

  // Make sure the account still exists (e.g. after account deletion).
  const user = await User.findById(payload.sub);
  if (!user) {
    throw new ApiError(401, 'This account no longer exists.');
  }

  req.user = user;
  req.userId = user._id;
  next();
});

// Must run after protect. Only creator accounts can access creator endpoints.
const protectCreator = asyncHandler(async (req, _res, next) => {
  if (req.user.role !== 'creator' || !req.user.influencer) {
    throw new ApiError(403, 'This area is only available for creator accounts.');
  }

  // Lazy require avoids a circular dependency at module load time.
  const influencer = await require('../models/Influencer').findById(req.user.influencer);
  if (!influencer) {
    throw new ApiError(404, 'Creator profile not found.');
  }

  req.influencer = influencer;
  next();
});

module.exports = { signToken, protect, protectCreator };
