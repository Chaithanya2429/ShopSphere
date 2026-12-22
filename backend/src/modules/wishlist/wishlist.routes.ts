import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import {
  wishlistProductParamSchema,
  getWishlist,
  addToWishlist,
  removeFromWishlist,
  moveToCart,
} from './wishlist.controller.js';

const router = Router();

router.use(authenticate, authorize('CUSTOMER'));

router.get('/', getWishlist);
router.post('/:productId', validate(wishlistProductParamSchema), addToWishlist);
router.delete(
  '/:productId',
  validate(wishlistProductParamSchema),
  removeFromWishlist
);
router.post(
  '/:productId/move-to-cart',
  validate(wishlistProductParamSchema),
  moveToCart
);

export default router;
