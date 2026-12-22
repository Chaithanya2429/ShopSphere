import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import {
  createComplaintSchema,
  resolveComplaintSchema,
  adminComplaintsQuerySchema,
} from './complaint.controller.js';
import {
  createComplaint,
  getMyComplaints,
  getAdminComplaints,
  resolveComplaint,
} from './complaint.controller.js';

const router = Router();

router.use(authenticate);

router.post('/', authorize('CUSTOMER'), validate(createComplaintSchema), createComplaint);
router.get('/my', authorize('CUSTOMER'), getMyComplaints);

router.get(
  '/admin',
  authorize('ADMIN'),
  validate(adminComplaintsQuerySchema),
  getAdminComplaints
);
router.patch(
  '/:id/resolve',
  authorize('ADMIN'),
  validate(resolveComplaintSchema),
  resolveComplaint
);

export default router;
