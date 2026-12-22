import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import {
  createCategorySchema,
  updateCategorySchema,
  categoryIdParamSchema,
} from './category.validator.js';
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from './category.controller.js';

const router = Router();

router.get('/', getCategories);

router.post(
  '/',
  authenticate,
  authorize('ADMIN'),
  validate(createCategorySchema),
  createCategory
);

router.patch(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  validate(updateCategorySchema),
  updateCategory
);

router.delete(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  validate(categoryIdParamSchema),
  deleteCategory
);

export default router;
