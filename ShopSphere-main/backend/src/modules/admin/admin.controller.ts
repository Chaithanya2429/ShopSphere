import { Request, Response } from 'express';
import { z } from 'zod';
import { User } from '../users/user.model.js';
import { sanitizeUser } from '../auth/auth.service.js';
import { notifyUser } from '../notifications/notification.service.js';
import { AppError } from '../../utils/AppError.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/apiResponse.js';

export const updateSellerStatusSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid seller ID format'),
  }),
  body: z.object({
    status: z.enum(['APPROVED', 'REJECTED'], {
      required_error: 'Status must be APPROVED or REJECTED',
    }),
    rejectionReason: z
      .string()
      .trim()
      .min(3, 'Rejection reason must be at least 3 characters')
      .max(500, 'Rejection reason cannot exceed 500 characters')
      .optional(),
  }),
});

export const getPendingSellers = asyncHandler(async (_req: Request, res: Response) => {
  const pendingSellers = await User.find({
    role: 'SELLER',
    'sellerProfile.approvalStatus': 'PENDING',
  }).sort({ createdAt: -1 });

  const sellers = pendingSellers.map(sanitizeUser);

  sendResponse(res, 200, 'Pending sellers fetched successfully', {
    count: sellers.length,
    sellers,
  });
});

export const updateSellerStatus = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status, rejectionReason } = req.body as z.infer<
    typeof updateSellerStatusSchema
  >['body'];

  const seller = await User.findById(id);
  if (!seller) {
    throw new AppError('Seller not found.', 404);
  }

  if (seller.role !== 'SELLER' || !seller.sellerProfile) {
    throw new AppError('Target user is not a registered seller.', 400);
  }

  seller.sellerProfile.approvalStatus = status;
  seller.sellerProfile.rejectionReason =
    status === 'REJECTED' ? rejectionReason : undefined;

  await seller.save();

  const statusLabel = status === 'APPROVED' ? 'Approved' : 'Rejected';
  const notificationMessage =
    status === 'APPROVED'
      ? `Congratulations! Your seller store "${seller.sellerProfile.storeName}" has been approved. You can now list products and receive orders.`
      : `Your seller application for "${seller.sellerProfile.storeName}" was rejected.${
          rejectionReason ? ` Reason: ${rejectionReason}` : ''
        }`;

  await notifyUser({
    userId: seller._id.toString(),
    email: seller.email,
    type: 'SELLER_APPROVAL',
    title: `Seller Application ${statusLabel}`,
    message: notificationMessage,
    sendEmail: true,
    link: '/seller/dashboard',
    metadata: {
      approvalStatus: status,
      ...(rejectionReason ? { rejectionReason } : {}),
    },
  }).catch((err) => console.error('Seller approval notification failed:', err));

  sendResponse(
    res,
    200,
    `Seller ${status.toLowerCase()} successfully`,
    { seller: sanitizeUser(seller) }
  );
});
