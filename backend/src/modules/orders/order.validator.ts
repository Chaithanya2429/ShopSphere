import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const parseNumber = (val: unknown) => {
  if (val === undefined || val === null || val === '') return undefined;
  const num = Number(val);
  return Number.isNaN(num) ? val : num;
};

export const checkoutSchema = z.object({
  body: z.object({
    shippingAddress: z.object({
      fullName: z.string().trim().min(2, 'Full name is required').max(100),
      phone: z.string().trim().min(7, 'Valid phone number is required').max(20),
      street: z.string().trim().min(5, 'Street address is required').max(200),
      city: z.string().trim().min(2, 'City is required').max(100),
      state: z.string().trim().min(2, 'State is required').max(100),
      postalCode: z.string().trim().min(3, 'Postal code is required').max(20),
      country: z.string().trim().min(2, 'Country is required').max(100).default('India'),
    }),
  }),
});

export const orderIdParamSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid order ID format'),
  }),
});

export const cancelSubOrderSchema = z.object({
  params: z.object({
    subOrderId: z.string().regex(objectIdRegex, 'Invalid sub-order ID format'),
  }),
  body: z.object({
    cancellationReason: z
      .string()
      .trim()
      .min(3, 'Cancellation reason must be at least 3 characters')
      .max(500)
      .optional(),
  }),
});

export const sellerManageOrdersQuerySchema = z.object({
  query: z.object({
    status: z
      .enum([
        'PLACED',
        'CONFIRMED',
        'PROCESSING',
        'SHIPPED',
        'DELIVERED',
        'CANCELLED',
        'REFUND_REQUESTED',
        'REFUNDED',
      ])
      .optional(),
    page: z.preprocess(
      parseNumber,
      z.number().int().min(1).optional()
    ),
    limit: z.preprocess(
      parseNumber,
      z.number().int().min(1).max(50).optional()
    ),
  }),
});

export const updateSubOrderStatusSchema = z.object({
  params: z.object({
    subOrderId: z.string().regex(objectIdRegex, 'Invalid sub-order ID format'),
  }),
  body: z.object({
    status: z.enum(['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'], {
      required_error: 'Target status is required',
    }),
    trackingNumber: z.string().trim().min(3).max(100).optional(),
    note: z.string().trim().max(300).optional(),
  }),
});

export const adminAllOrdersQuerySchema = z.object({
  query: z.object({
    paymentStatus: z
      .enum(['PENDING', 'PAID', 'FAILED', 'REFUNDED'])
      .optional(),
    page: z.preprocess(
      parseNumber,
      z.number().int().min(1).optional()
    ),
    limit: z.preprocess(
      parseNumber,
      z.number().int().min(1).max(50).optional()
    ),
  }),
});

export const verifyPaymentSchema = z.object({
  body: z.object({
    razorpayOrderId: z
      .string({ required_error: 'razorpayOrderId is required' })
      .trim()
      .min(1),
    razorpayPaymentId: z
      .string({ required_error: 'razorpayPaymentId is required' })
      .trim()
      .min(1),
    razorpaySignature: z
      .string({ required_error: 'razorpaySignature is required' })
      .trim()
      .min(1),
  }),
});
