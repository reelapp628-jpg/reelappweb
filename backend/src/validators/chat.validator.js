/**
 * Zod schemas for chat thread creation and sending messages.
 */
const { z } = require('zod');
const { influencerId } = require('./common.validator');

const ensureThreadSchema = z.object({
  influencerId,
});

const sendMessageSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, 'Write a message')
    .max(2000, 'Message is too long'),
});

module.exports = { ensureThreadSchema, sendMessageSchema };
