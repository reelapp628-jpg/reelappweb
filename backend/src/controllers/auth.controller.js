/**
 * Account endpoints: signup (business), login, me, updateMe, changePassword, deleteMe, logout.
 * Cleans up replaced/deleted Cloudinary media on profile update and account deletion.
 */
const User = require('../models/User');
const Notification = require('../models/Notification');
const Booking = require('../models/Booking');
const Thread = require('../models/Thread');
const Transaction = require('../models/Transaction');
const SupportTicket = require('../models/SupportTicket');
const Review = require('../models/Review');
const Influencer = require('../models/Influencer');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { signToken } = require('../middleware/auth');
const { toUser } = require('../utils/serializers');
const { deleteCloudinaryUrls } = require('../services/cloudinary.service');
const env = require('../config/env');
const jwt = require('jsonwebtoken');
const jwksRsa = require('jwks-rsa');

const jwksClients = new Map();

function getAuth0Identity(idToken, domain) {
  let decoded;
  try {
    decoded = jwt.decode(idToken, { complete: true });
  } catch {
    decoded = null;
  }
  if (!decoded?.header?.kid || decoded.header.alg !== 'RS256') {
    throw new ApiError(401, 'Google sign-in could not be verified. Please try again.');
  }

  let client = jwksClients.get(domain);
  if (!client) {
    client = jwksRsa({
      jwksUri: `https://${domain}/.well-known/jwks.json`,
      cache: true,
      rateLimit: true,
      jwksRequestsPerMinute: 10,
      timeout: 5000,
    });
    jwksClients.set(domain, client);
  }

  return new Promise((resolve, reject) => {
    client.getSigningKey(decoded.header.kid, (keyError, key) => {
      if (keyError || !key) {
        const unavailable = ['ECONNRESET', 'ECONNREFUSED', 'ETIMEDOUT', 'ENOTFOUND'].includes(keyError?.code);
        reject(
          new ApiError(
            unavailable ? 503 : 401,
            unavailable
              ? 'Google sign-in is temporarily unavailable. Please try again.'
              : 'Google sign-in could not be verified. Please try again.',
          ),
        );
        return;
      }
      try {
        const identity = jwt.verify(idToken, key.getPublicKey(), {
          algorithms: ['RS256'],
          issuer: `https://${domain}/`,
          audience: env.auth0.clientId,
        });
        resolve(identity);
      } catch {
        reject(new ApiError(401, 'Google sign-in could not be verified. Please try again.'));
      }
    });
  });
}

const signup = asyncHandler(async (req, res) => {
  const { name, email, password, phone, businessName, businessType, city, area } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const user = new User({
    name,
    email,
    phone,
    businessName,
    businessType,
    city,
    area,
    avatar: '',
    role: 'business',
  });
  await user.setPassword(password);
  await user.save();

  await Notification.create({
    user: user._id,
    type: 'system',
    title: 'Welcome to CreatorBook',
    message: 'Discover creators, book shoots and grow your business online.',
    route: '/explore',
  });

  res.status(201).json({
    success: true,
    data: {
      token: signToken(user),
      user: toUser(user),
    },
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new ApiError(401, 'Email or password is incorrect.');
  }

  const valid = await user.verifyPassword(password);
  if (!valid) {
    throw new ApiError(401, 'Email or password is incorrect.');
  }

  user.lastActiveAt = new Date();
  await user.save({ validateBeforeSave: false });

  res.json({
    success: true,
    data: {
      token: signToken(user),
      user: toUser(user),
    },
  });
});

const googleLogin = asyncHandler(async (req, res) => {
  const domain = String(env.auth0.domain || '').replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  if (!domain || !env.auth0.clientId) {
    throw new ApiError(503, 'Google sign-in is not configured on the server.');
  }
  const identity = await getAuth0Identity(req.body.idToken, domain);
  if (!identity || typeof identity !== 'object') {
    throw new ApiError(401, 'Google sign-in could not be verified. Please try again.');
  }
  const emailAddress = typeof identity.email === 'string' ? identity.email.trim().toLowerCase() : '';
  const auth0Sub = typeof identity.sub === 'string' ? identity.sub : '';
  const name = typeof identity.name === 'string' ? identity.name.trim() : '';
  if (!emailAddress || !auth0Sub.startsWith('google-oauth2|') || identity.email_verified !== true) {
    throw new ApiError(401, 'Use a Google account with a verified email address.');
  }

  let user = await User.findOne({ email: emailAddress }).select('+auth0Sub');
  let created = false;
  if (user && user.role !== 'business') {
    throw new ApiError(409, 'This Google email is already registered as a creator account.');
  }
  if (user?.auth0Sub && user.auth0Sub !== auth0Sub) {
    throw new ApiError(409, 'This email is connected to a different Google identity. Contact support.');
  }
  if (!user) {
    user = new User({
      name: name || emailAddress.split('@')[0],
      email: emailAddress,
      auth0Sub,
      phone: '',
      businessName: '',
      businessType: '',
      city: '',
      area: '',
      avatar: typeof identity.picture === 'string' ? identity.picture : '',
      role: 'business',
    });
    created = true;
  } else {
    user.auth0Sub = auth0Sub;
    if (name) user.name = name;
    if (!user.avatar && typeof identity.picture === 'string') user.avatar = identity.picture;
  }
  user.lastActiveAt = new Date();
  await user.save();

  if (created) {
    await Notification.create({
      user: user._id,
      type: 'system',
      title: 'Welcome to CreatorBook',
      message: 'Discover creators, book shoots and grow your business online.',
      route: '/explore',
    });
  }

  res.status(created ? 201 : 200).json({
    success: true,
    data: {
      token: signToken(user),
      user: toUser(user),
      needsProfileCompletion: !user.phone || !user.businessName || !user.city,
    },
  });
});

const me = asyncHandler(async (req, res) => {
  res.json({ success: true, data: toUser(req.user) });
});

const updateMe = asyncHandler(async (req, res) => {
  const allowed = [
    'name',
    'phone',
    'businessName',
    'businessType',
    'city',
    'area',
    'bio',
    'avatar',
  ];
  const previousAvatar = req.user.avatar;

  for (const field of allowed) {
    if (req.body[field] !== undefined) {
      req.user[field] = req.body[field];
    }
  }

  await req.user.save();
  if (previousAvatar && previousAvatar !== req.user.avatar) {
    await deleteCloudinaryUrls([previousAvatar]);
  }
  res.json({ success: true, data: toUser(req.user), message: 'Profile updated' });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');

  const valid = await user.verifyPassword(currentPassword);
  if (!valid) {
    throw new ApiError(400, 'Current password is incorrect.');
  }

  await user.setPassword(newPassword);
  await user.save();
  res.json({ success: true, message: 'Password updated successfully' });
});

const deleteMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+passwordHash');
  const valid = await user.verifyPassword(req.body.password);
  if (!valid) {
    throw new ApiError(400, 'Password is incorrect.');
  }

  const assetsToRemove = [user.avatar];
  const influencerId = user.role === 'creator' && user.influencer ? user.influencer : null;

  if (influencerId) {
    const influencer = await Influencer.findById(influencerId);
    if (influencer) {
      assetsToRemove.push(influencer.image, influencer.cover, ...(influencer.portfolio || []));
      await influencer.deleteOne();
    }
  }

  await Promise.all([
    Booking.deleteMany({ user: user._id }),
    Thread.deleteMany({ user: user._id }),
    influencerId ? Thread.deleteMany({ influencer: influencerId }) : Promise.resolve(),
    Notification.deleteMany({ user: user._id }),
    Transaction.deleteMany({ user: user._id }),
    SupportTicket.deleteMany({ user: user._id }),
    Review.deleteMany({ user: user._id }),
  ]);
  await user.deleteOne();
  await deleteCloudinaryUrls(assetsToRemove);

  res.json({ success: true, message: 'Account deleted' });
});

const logout = asyncHandler(async (_req, res) => {
  res.json({ success: true, message: 'Logged out' });
});

module.exports = { signup, login, googleLogin, me, updateMe, changePassword, deleteMe, logout };
