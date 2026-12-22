import { Request, Response } from 'express';
import { AppError } from '../../utils/AppError.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/apiResponse.js';
import { VendorOrder } from '../orders/order.model.js';
import { Product } from '../products/product.model.js';
import { Review } from './review.model.js';

export const getProductReviews = asyncHandler(
  async (req: Request, res: Response) => {
    const productId = req.params.productId as string;
    const page = req.query.page ? Number(req.query.page) : 1;
    const limit = req.query.limit ? Math.min(Number(req.query.limit), 50) : 10;
    const skip = (page - 1) * limit;

    const [reviews, total] = await Promise.all([
      Review.find({ product: productId })
        .populate('customer', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Review.countDocuments({ product: productId }),
    ]);

    sendResponse(res, 200, 'Product reviews fetched successfully', {
      reviews,
      pagination: {
        total,
        page,
        pages: Math.ceil(total / limit),
        limit,
      },
    });
  }
);

export const createReview = asyncHandler(async (req: Request, res: Response) => {
  const productId = req.params.productId as string;
  const customerId = req.user!.userId;
  const { rating, comment } = req.body as { rating: number; comment: string };

  const productExists = await Product.exists({ _id: productId, isActive: true });
  if (!productExists) {
    throw new AppError('Product not found.', 404);
  }

  const existingReview = await Review.exists({
    product: productId,
    customer: customerId,
  });
  if (existingReview) {
    throw new AppError('You have already reviewed this product.', 409);
  }

  const deliveredSubOrder = await VendorOrder.findOne({
    customer: customerId,
    status: 'DELIVERED',
    'items.product': productId,
  });

  if (!deliveredSubOrder) {
    throw new AppError('You can only review delivered products', 403);
  }

  const review = await Review.create({
    product: productId,
    customer: customerId,
    subOrder: deliveredSubOrder._id,
    rating,
    comment: comment.trim(),
  });

  await review.populate('customer', 'name');

  sendResponse(res, 201, 'Review submitted successfully', { review });
});

export const deleteReview = asyncHandler(async (req: Request, res: Response) => {
  const id = req.params.id as string;

  const review = await Review.findById(id);
  if (!review) {
    throw new AppError('Review not found.', 404);
  }

  if (
    req.user!.role !== 'ADMIN' &&
    review.customer.toString() !== req.user!.userId
  ) {
    throw new AppError(
      'Forbidden: you can only delete your own reviews.',
      403
    );
  }

  await Review.findOneAndDelete({ _id: review._id });

  sendResponse(res, 200, 'Review deleted successfully');
});
