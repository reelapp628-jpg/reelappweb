/**
 * Zod schema for updating user settings.
 */
const { z } = require('zod');

const updateSettingsSchema = z
  .object({
    pushBooking: z.boolean(),
    pushMessages: z.boolean(),
    offers: z.boolean(),
    theme: z.enum(['light', 'dark', 'system'], {
      errorMap: () => ({ message: 'Choose light, dark or system theme' }),
    }),
    language: z.string().trim().min(2, 'Choose a valid language').max(40, 'Language name is too long'),
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Provide at least one setting to update',
  });

module.exports = { updateSettingsSchema };
