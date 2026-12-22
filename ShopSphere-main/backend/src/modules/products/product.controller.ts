import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/apiResponse.js';
import * as productService from './product.service.js';

export const getProducts = asyncHandler(async (req: Request, res: Response) => {
  const result = await productService.listProducts(
    req.query as unknown as productService.ListProductsQuery
  );

  sendResponse(res, 200, 'Products fetched successfully', result);
});

export const getProductById = asyncHandler(async (req: Request, res: Response) => {
  const product = await productService.getProductById(req.params.id as string);
  sendResponse(res, 200, 'Product fetched successfully', { product });
});

export const createProduct = asyncHandler(async (req: Request, res: Response) => {
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  const product = await productService.createProduct(
    req.user!.userId,
    req.body as productService.CreateProductInput,
    files
  );

  sendResponse(res, 201, 'Product created successfully', { product });
});

export const updateProduct = asyncHandler(async (req: Request, res: Response) => {
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  const product = await productService.updateProduct(
    req.params.id as string,
    req.user!.userId,
    req.body as productService.UpdateProductInput,
    files
  );

  sendResponse(res, 200, 'Product updated successfully', { product });
});

export const deleteProduct = asyncHandler(async (req: Request, res: Response) => {
  await productService.deleteProduct(
    req.params.id as string,
    req.user!.userId,
    req.user!.role
  );

  sendResponse(res, 200, 'Product deleted successfully');
});
