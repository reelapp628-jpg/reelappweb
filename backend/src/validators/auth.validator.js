/**
 * Zod schemas for auth endpoints (signup, login, profile update, password change, account deletion).
 */
const { z } = require('zod');
const { email, password, phone, PHONE_RE } = require('./common.validator');

const profilePhone = z
  .string()
  .trim()
  .max(20, 'Phone number is too long')
  .refine(
    (value) => value === '' || PHONE_RE.test(value.replace(/[\s-]/g, '')),
    'Enter a valid 10-digit mobile number',
  );

const signupSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name').max(80, 'Name is too long'),
  email,
  password: password(8),
  phone,
  businessName: z.string().trim().min(2, 'Enter your business name').max(120, 'Business name is too long'),
  businessType: z.string().trim().max(80, 'Business type is too long').optional().default(''),
  city: z.string().trim().min(2, 'Enter your city').max(60, 'City name is too long'),
  area: z.string().trim().max(80, 'Area name is too long').optional().default(''),
});

const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password').max(72, 'Password is too long'),
});

const googleLoginSchema = z.object({
  idToken: z.string().trim().min(20, 'Google sign-in token is missing').max(8192, 'Google sign-in token is too long'),
});

const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter your name').max(80, 'Name is too long'),
    phone: profilePhone,
    businessName: z.string().trim().min(2, 'Enter your business name').max(120, 'Business name is too long'),
    businessType: z.string().trim().max(80, 'Business type is too long'),
    city: z.string().trim().min(2, 'Enter your city').max(60, 'City name is too long'),
    area: z.string().trim().max(80, 'Area name is too long'),
    bio: z.string().trim().max(400, 'Bio is too long'),
    avatar: z
      .string()
      .trim()
      .max(500, 'URL is too long')
      .refine(
        (value) => value === '' || /^https?:\/\/[^\s]+$/i.test(value),
        'Enter a valid http(s) image URL',
      ),
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Provide at least one field to update',
  });

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password').max(72, 'Password is too long'),
  newPassword: password(8),
});

const deleteAccountSchema = z.object({
  password: z.string().min(1, 'Enter your password to confirm').max(72, 'Password is too long'),
});

module.exports = {
  signupSchema,
  loginSchema,
  googleLoginSchema,
  updateProfileSchema,
  changePasswordSchema,
  deleteAccountSchema,
};
