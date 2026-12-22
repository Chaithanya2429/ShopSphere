import { Router } from 'express';
import { validate } from '../../middleware/validate.middleware.js';
import { authenticate } from '../../middleware/auth.middleware.js';
import {
  registerSchema,
  registerSellerSchema,
  loginSchema,
} from './auth.validator.js';
import {
  register,
  registerSeller,
  login,
  refresh,
  logout,
  getMe,
} from './auth.controller.js';

const router = Router();

router.post('/register', validate(registerSchema), register);
router.post('/register-seller', validate(registerSellerSchema), registerSeller);
router.post('/login', validate(loginSchema), login);
router.post('/refresh', refresh);
router.post('/logout', logout);
router.get('/me', authenticate, getMe);

export default router;
