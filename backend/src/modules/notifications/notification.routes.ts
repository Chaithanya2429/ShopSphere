import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import {
  notificationIdParamSchema,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from './notification.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', getNotifications);
router.patch('/read-all', markAllNotificationsRead);
router.patch('/:id/read', validate(notificationIdParamSchema), markNotificationRead);

export default router;
