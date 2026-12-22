import { Request, Response } from 'express';
import { AppError } from '../../utils/AppError.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/apiResponse.js';
import * as paymentService from './payment.service.js';

export const verifyPayment = asyncHandler(async (req: Request, res: Response) => {
  const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body as {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  };

  const result = await paymentService.verifyAndCapturePayment(req.user!.userId, {
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
  });

  sendResponse(res, 200, 'Payment verified and order confirmed', result);
});

export const razorpayWebhook = asyncHandler(async (req: Request, res: Response) => {
  if (!Buffer.isBuffer(req.body)) {
    throw new AppError(
      'Webhook endpoint requires raw JSON body buffer.',
      400
    );
  }

  const signature = req.headers['x-razorpay-signature'] as string | undefined;
  const result = await paymentService.handleRazorpayWebhook(req.body, signature);

  sendResponse(res, 200, 'Webhook processed', result);
});
