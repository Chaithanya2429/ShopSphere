import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.middleware.js';
import { upload } from '../../middleware/upload.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import {
  createProductSchema,
  updateProductSchema,
  productIdParamSchema,
  listProductsQuerySchema,
} from './product.validator.js';
import {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} from './product.controller.js';

const router = Router();

router.get('/', validate(listProductsQuerySchema), getProducts);
router.get('/:id', validate(productIdParamSchema), getProductById);

router.post(
  '/',
  authenticate,
  authorize('SELLER'),
  upload.array('images', 5),
  validate(createProductSchema),
  createProduct
);

router.patch(
  '/:id',
  authenticate,
  authorize('SELLER'),
  upload.array('images', 5),
  validate(updateProductSchema),
  updateProduct
);

router.delete(
  '/:id',
  authenticate,
  authorize('SELLER', 'ADMIN'),
  validate(productIdParamSchema),
  deleteProduct
);

export default router;
