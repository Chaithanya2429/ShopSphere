import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import {
  checkoutSchema,
  orderIdParamSchema,
  cancelSubOrderSchema,
  sellerManageOrdersQuerySchema,
  updateSubOrderStatusSchema,
  adminAllOrdersQuerySchema,
} from './order.validator.js';
import {
  checkout,
  getMyOrders,
  getOrderById,
  cancelSubOrder,
  getSellerOrders,
  updateSellerSubOrderStatus,
  getAdminOrders,
} from './order.controller.js';

const router = Router();

router.use(authenticate);

// Customer endpoints
router.post('/checkout', authorize('CUSTOMER'), validate(checkoutSchema), checkout);
router.get('/my-orders', authorize('CUSTOMER'), getMyOrders);
router.patch(
  '/sub-orders/:subOrderId/cancel',
  authorize('CUSTOMER'),
  validate(cancelSubOrderSchema),
  cancelSubOrder
);

// Seller endpoints
router.get(
  '/seller/manage',
  authorize('SELLER'),
  validate(sellerManageOrdersQuerySchema),
  getSellerOrders
);
router.patch(
  '/seller/sub-orders/:subOrderId/status',
  authorize('SELLER'),
  validate(updateSubOrderStatusSchema),
  updateSellerSubOrderStatus
);

// Admin endpoints
router.get(
  '/admin/all',
  authorize('ADMIN'),
  validate(adminAllOrdersQuerySchema),
  getAdminOrders
);

// Shared order details & invoice endpoint (Customer owner, involved Seller, or Admin)
router.get(
  '/:id',
  authorize('CUSTOMER', 'SELLER', 'ADMIN'),
  validate(orderIdParamSchema),
  getOrderById
);

export default router;
