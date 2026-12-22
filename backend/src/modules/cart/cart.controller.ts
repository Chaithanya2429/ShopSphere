import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/apiResponse.js';
import * as cartService from './cart.service.js';

export const getCart = asyncHandler(async (req: Request, res: Response) => {
  const result = await cartService.getHydratedCart(req.user!.userId);
  sendResponse(res, 200, 'Cart fetched successfully', result);
});

export const addToCart = asyncHandler(async (req: Request, res: Response) => {
  const { productId, quantity = 1 } = req.body as {
    productId: string;
    quantity?: number;
  };

  const result = await cartService.addItemToCart(
    req.user!.userId,
    productId,
    quantity
  );

  sendResponse(res, 200, 'Item added to cart successfully', result);
});

export const updateCartItem = asyncHandler(async (req: Request, res: Response) => {
  const productId = req.params.productId as string;
  const { quantity } = req.body as { quantity: number };

  const result = await cartService.updateCartItemQuantity(
    req.user!.userId,
    productId,
    quantity
  );

  sendResponse(res, 200, 'Cart updated successfully', result);
});

export const removeFromCart = asyncHandler(async (req: Request, res: Response) => {
  const productId = req.params.productId as string;
  const result = await cartService.removeCartItem(req.user!.userId, productId);

  sendResponse(res, 200, 'Item removed from cart successfully', result);
});

export const clearCart = asyncHandler(async (req: Request, res: Response) => {
  const result = await cartService.clearCart(req.user!.userId);
  sendResponse(res, 200, 'Cart cleared successfully', result);
});
