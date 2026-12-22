import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import {
  getPendingSellers,
  updateSellerStatus,
  updateSellerStatusSchema,
} from './admin.controller.js';

const router = Router();

router.use(authenticate, authorize('ADMIN'));

router.get('/sellers/pending', getPendingSellers);
router.patch(
  '/sellers/:id/status',
  validate(updateSellerStatusSchema),
  updateSellerStatus
);

export default router;
