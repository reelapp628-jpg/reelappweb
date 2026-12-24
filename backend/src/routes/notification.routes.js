/**
 * Notification routes (/api/v1/notifications).
 */
const express = require('express');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { idParamSchema, notificationsQuerySchema } = require('../validators/common.validator');
const {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
} = require('../controllers/notification.controller');

const router = express.Router();

router.use(protect);

router.get('/', validate(notificationsQuerySchema, 'query'), listNotifications);
router.patch('/read-all', markAllNotificationsRead);
router.patch('/:id/read', validate(idParamSchema, 'params'), markNotificationRead);
router.delete('/:id', validate(idParamSchema, 'params'), deleteNotification);

module.exports = router;
