import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import {
  addToCartSchema,
  updateCartItemSchema,
  cartItemParamSchema,
} from './cart.validator.js';
import {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
} from './cart.controller.js';

const router = Router();

router.use(authenticate, authorize('CUSTOMER'));

router.get('/', getCart);
router.post('/items', validate(addToCartSchema), addToCart);
router.patch('/items/:productId', validate(updateCartItemSchema), updateCartItem);
router.delete('/items/:productId', validate(cartItemParamSchema), removeFromCart);
router.delete('/', clearCart);

export default router;
