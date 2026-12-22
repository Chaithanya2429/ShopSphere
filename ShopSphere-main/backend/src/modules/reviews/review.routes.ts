import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import {
  createReviewSchema,
  getProductReviewsSchema,
  reviewIdParamSchema,
} from './review.validator.js';
import {
  getProductReviews,
  createReview,
  deleteReview,
} from './review.controller.js';

const router = Router();

router.get(
  '/product/:productId',
  validate(getProductReviewsSchema),
  getProductReviews
);

router.post(
  '/product/:productId',
  authenticate,
  authorize('CUSTOMER'),
  validate(createReviewSchema),
  createReview
);

router.delete(
  '/:id',
  authenticate,
  authorize('CUSTOMER', 'ADMIN'),
  validate(reviewIdParamSchema),
  deleteReview
);

export default router;
