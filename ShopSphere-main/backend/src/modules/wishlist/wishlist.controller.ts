import { Request, Response } from 'express';
import { z } from 'zod';
import { AppError } from '../../utils/AppError.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/apiResponse.js';
import { Product } from '../products/product.model.js';
import * as cartService from '../cart/cart.service.js';
import { Wishlist } from './wishlist.model.js';

const WISHLIST_PRODUCT_SELECT = 'name price images stock ratingsAverage isActive';

export const wishlistProductParamSchema = z.object({
  params: z.object({
    productId: z
      .string()
      .regex(/^[0-9a-fA-F]{24}$/, 'Invalid product ID format'),
  }),
});

export const getWishlist = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const wishlist = await Wishlist.findOne({ user: userId }).populate(
    'products',
    WISHLIST_PRODUCT_SELECT
  );

  sendResponse(res, 200, 'Wishlist fetched successfully', {
    wishlist: wishlist ?? { user: userId, products: [] },
  });
});

export const addToWishlist = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const productId = req.params.productId as string;

  const product = await Product.findById(productId);
  if (!product || !product.isActive) {
    throw new AppError('Product not found or is currently unavailable.', 404);
  }

  const wishlist = await Wishlist.findOneAndUpdate(
    { user: userId },
    { $addToSet: { products: product._id } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  ).populate('products', WISHLIST_PRODUCT_SELECT);

  sendResponse(res, 200, 'Product added to wishlist successfully', {
    wishlist,
  });
});

export const removeFromWishlist = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const productId = req.params.productId as string;

    const wishlist = await Wishlist.findOneAndUpdate(
      { user: userId },
      { $pull: { products: productId } },
      { new: true }
    ).populate('products', WISHLIST_PRODUCT_SELECT);

    sendResponse(res, 200, 'Product removed from wishlist successfully', {
      wishlist: wishlist ?? { user: userId, products: [] },
    });
  }
);

export const moveToCart = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const productId = req.params.productId as string;

  const product = await Product.findById(productId);
  if (!product || !product.isActive) {
    throw new AppError('Product not found or is currently unavailable.', 404);
  }

  if (product.stock < 1) {
    throw new AppError(`${product.name} is currently out of stock.`, 400);
  }

  const cartResult = await cartService.addItemToCart(userId, productId, 1);

  const wishlist = await Wishlist.findOneAndUpdate(
    { user: userId },
    { $pull: { products: productId } },
    { new: true }
  ).populate('products', WISHLIST_PRODUCT_SELECT);

  sendResponse(res, 200, 'Product moved to cart successfully', {
    ...cartResult,
    wishlist: wishlist ?? { user: userId, products: [] },
  });
});
