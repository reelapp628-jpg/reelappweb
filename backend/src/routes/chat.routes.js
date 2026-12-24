/**
 * Business chat routes (/api/v1/threads).
 */
const express = require('express');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { ensureThreadSchema, sendMessageSchema } = require('../validators/chat.validator');
const { idParamSchema } = require('../validators/common.validator');
const {
  listThreads,
  getThread,
  startThread,
  sendMessage,
  markThreadRead,
} = require('../controllers/chat.controller');

const router = express.Router();

router.use(protect);

router.get('/', listThreads);
router.post('/', validate(ensureThreadSchema), startThread);
router.get('/:id', validate(idParamSchema, 'params'), getThread);
router.post('/:id/messages', validate(idParamSchema, 'params'), validate(sendMessageSchema), sendMessage);
router.patch('/:id/read', validate(idParamSchema, 'params'), markThreadRead);

module.exports = router;
