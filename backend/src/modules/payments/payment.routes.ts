import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { verifyPaymentSchema } from '../orders/order.validator.js';
import { verifyPayment } from './payment.controller.js';

const router = Router();

router.post(
  '/verify',
  authenticate,
  authorize('CUSTOMER'),
  validate(verifyPaymentSchema),
  verifyPayment
);

export default router;
