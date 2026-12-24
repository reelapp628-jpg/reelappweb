/**
 * Zod schema for creating a support ticket.
 */
const { z } = require('zod');

const createTicketSchema = z.object({
  subject: z.string().trim().min(3, 'Add a subject').max(140, 'Subject is too long'),
  message: z
    .string()
    .trim()
    .min(10, 'Describe your issue in a little more detail')
    .max(2000, 'Message is too long'),
  category: z
    .enum(['booking', 'payment', 'content', 'account', 'other'], {
      errorMap: () => ({ message: 'Choose a valid category' }),
    })
    .optional()
    .default('other'),
  reference: z.string().trim().max(80, 'Reference is too long').optional().default(''),
});

module.exports = { createTicketSchema };
