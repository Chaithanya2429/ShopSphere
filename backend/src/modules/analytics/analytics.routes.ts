import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.middleware.js';
import {
  getCustomerDashboard,
  getSellerDashboard,
  getAdminDashboard,
} from './analytics.controller.js';

const router = Router();

router.use(authenticate);

router.get('/customer', authorize('CUSTOMER'), getCustomerDashboard);
router.get('/seller', authorize('SELLER'), getSellerDashboard);
router.get('/admin', authorize('ADMIN'), getAdminDashboard);

export default router;
