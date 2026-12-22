import { Request, Response } from 'express';
import { Category } from './category.model.js';
import { Product } from '../products/product.model.js';
import { AppError } from '../../utils/AppError.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/apiResponse.js';

export const getCategories = asyncHandler(async (_req: Request, res: Response) => {
  const categories = await Category.find({ isActive: true }).sort({ name: 1 });
  sendResponse(res, 200, 'Categories fetched successfully', {
    count: categories.length,
    categories,
  });
});

export const createCategory = asyncHandler(async (req: Request, res: Response) => {
  const { name, description, isActive } = req.body as {
    name: string;
    description?: string;
    isActive?: boolean;
  };

  const existing = await Category.findOne({
    name: { $regex: new RegExp(`^${name.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
  });

  if (existing) {
    throw new AppError('A category with this name already exists.', 409);
  }

  const category = await Category.create({
    name: name.trim(),
    ...(description !== undefined ? { description: description.trim() } : {}),
    ...(isActive !== undefined ? { isActive } : {}),
  });

  sendResponse(res, 201, 'Category created successfully', { category });
});

export const updateCategory = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { name, description, isActive } = req.body as {
    name?: string;
    description?: string;
    isActive?: boolean;
  };

  const category = await Category.findById(id);
  if (!category) {
    throw new AppError('Category not found.', 404);
  }

  if (name !== undefined) {
    const trimmedName = name.trim();
    const duplicate = await Category.findOne({
      _id: { $ne: id },
      name: { $regex: new RegExp(`^${trimmedName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
    });
    if (duplicate) {
      throw new AppError('Another category with this name already exists.', 409);
    }
    category.name = trimmedName;
  }

  if (description !== undefined) {
    category.description = description.trim();
  }

  if (isActive !== undefined) {
    category.isActive = isActive;
  }

  await category.save();

  sendResponse(res, 200, 'Category updated successfully', { category });
});

export const deleteCategory = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  const category = await Category.findById(id);
  if (!category) {
    throw new AppError('Category not found.', 404);
  }

  const activeProductsExist = await Product.exists({
    category: id,
    isActive: true,
  });

  if (activeProductsExist) {
    throw new AppError(
      'Cannot delete category while active products are assigned to it.',
      409
    );
  }

  await category.deleteOne();

  sendResponse(res, 200, 'Category deleted successfully');
});
