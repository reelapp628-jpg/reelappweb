/**
 * Support routes (/api/v1/support).
 */
const express = require('express');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { createTicketSchema } = require('../validators/support.validator');
const { supportQuerySchema, idParamSchema } = require('../validators/common.validator');
const {
  getSupportContent,
  createTicket,
  listTickets,
  getTicket,
} = require('../controllers/support.controller');

const router = express.Router();

router.get('/', validate(supportQuerySchema, 'query'), getSupportContent);

router.use(protect);
router.post('/tickets', validate(createTicketSchema), createTicket);
router.get('/tickets', listTickets);
router.get('/tickets/:id', validate(idParamSchema, 'params'), getTicket);

module.exports = router;
