import { FilterQuery, SortOrder } from 'mongoose';
import {
  uploadBufferToCloudinary,
  deleteFromCloudinary,
  CloudinaryUploadResult,
} from '../../config/cloudinary.js';
import { AppError } from '../../utils/AppError.js';
import { Category } from '../categories/category.model.js';
import { UserRole } from '../users/user.model.js';
import { Product, IProduct } from './product.model.js';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;
const PRODUCT_IMAGE_FOLDER = 'shopsphere/products';
const MAX_PRODUCT_IMAGES = 5;

export interface ListProductsQuery {
  search?: string;
  category?: string;
  seller?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: 'true' | 'false';
  sort?: 'price_asc' | 'price_desc' | 'newest' | 'rating';
  page?: number;
  limit?: number;
}

export interface CreateProductInput {
  category: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  isActive?: boolean;
}

export interface UpdateProductInput {
  category?: string;
  name?: string;
  description?: string;
  price?: number | string;
  stock?: number | string;
  isActive?: boolean | string;
  removeImages?: string[] | string;
}

const normalizeBoolean = (val: boolean | string): boolean => {
  if (typeof val === 'boolean') return val;
  return val === 'true';
};

const normalizeRemoveImages = (val?: string[] | string): string[] => {
  if (!val) return [];
  if (Array.isArray(val)) return val.map((item) => item.trim()).filter(Boolean);
  const trimmed = val.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith('[')) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.filter((item): item is string => typeof item === 'string').map((s) => s.trim()).filter(Boolean);
      }
    } catch {
      return [trimmed];
    }
  }
  return [trimmed];
};

const getSortOption = (
  sort?: ListProductsQuery['sort']
): Record<string, SortOrder> => {
  switch (sort) {
    case 'price_asc':
      return { price: 1, createdAt: -1 };
    case 'price_desc':
      return { price: -1, createdAt: -1 };
    case 'rating':
      return { ratingsAverage: -1, ratingsCount: -1, createdAt: -1 };
    case 'newest':
    default:
      return { createdAt: -1 };
  }
};

const cleanupUploadedImages = async (images: CloudinaryUploadResult[]) => {
  if (images.length === 0) return;
  await Promise.allSettled(
    images.map((img) => deleteFromCloudinary(img.publicId))
  );
};

export const listProducts = async (rawQuery: ListProductsQuery) => {
  const page = rawQuery.page ? Number(rawQuery.page) : 1;
  const limit = rawQuery.limit ? Math.min(Number(rawQuery.limit), 50) : 12;

  const filter: FilterQuery<IProduct> = { isActive: true };

  if (rawQuery.search && rawQuery.search.trim().length > 0) {
    filter.$text = { $search: rawQuery.search.trim() };
  }

  if (rawQuery.category) {
    if (OBJECT_ID_REGEX.test(rawQuery.category)) {
      filter.category = rawQuery.category;
    } else {
      const categoryDoc = await Category.findOne({
        slug: rawQuery.category.toLowerCase(),
        isActive: true,
      }).select('_id');

      if (!categoryDoc) {
        return {
          products: [],
          pagination: { total: 0, page, pages: 0, limit },
        };
      }
      filter.category = categoryDoc._id;
    }
  }

  if (rawQuery.seller) {
    filter.seller = rawQuery.seller;
  }

  if (rawQuery.minPrice !== undefined || rawQuery.maxPrice !== undefined) {
    const priceFilter: Record<string, number> = {};
    if (rawQuery.minPrice !== undefined) {
      priceFilter.$gte = Number(rawQuery.minPrice);
    }
    if (rawQuery.maxPrice !== undefined) {
      priceFilter.$lte = Number(rawQuery.maxPrice);
    }
    filter.price = priceFilter;
  }

  if (rawQuery.inStock === 'true') {
    filter.stock = { $gt: 0 };
  } else if (rawQuery.inStock === 'false') {
    filter.stock = { $lte: 0 };
  }

  const sortOption = getSortOption(rawQuery.sort);
  const skip = (page - 1) * limit;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .populate('seller', 'name sellerProfile.storeName')
      .sort(sortOption)
      .skip(skip)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  return {
    products,
    pagination: {
      total,
      page,
      pages: Math.ceil(total / limit),
      limit,
    },
  };
};

export const getProductById = async (id: string) => {
  const product = await Product.findOne({ _id: id, isActive: true })
    .populate('category', 'name slug')
    .populate('seller', 'name sellerProfile.storeName');

  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  return product;
};

export const createProduct = async (
  sellerId: string,
  input: CreateProductInput,
  files: Express.Multer.File[]
) => {
  const category = await Category.findOne({
    _id: input.category,
    isActive: true,
  });

  if (!category) {
    throw new AppError('Category not found or is inactive.', 404);
  }

  let uploadedImages: CloudinaryUploadResult[] = [];
  if (files.length > 0) {
    uploadedImages = await Promise.all(
      files.map((file) =>
        uploadBufferToCloudinary(file.buffer, PRODUCT_IMAGE_FOLDER)
      )
    );
  }

  try {
    const product = await Product.create({
      seller: sellerId,
      category: input.category,
      name: input.name.trim(),
      description: input.description.trim(),
      price: Number(input.price),
      stock: Number(input.stock),
      images: uploadedImages,
      ...(input.isActive !== undefined
        ? { isActive: normalizeBoolean(input.isActive) }
        : {}),
    });

    await product.populate([
      { path: 'category', select: 'name slug' },
      { path: 'seller', select: 'name sellerProfile.storeName' },
    ]);

    return product;
  } catch (error) {
    await cleanupUploadedImages(uploadedImages);
    throw error;
  }
};

export const updateProduct = async (
  productId: string,
  sellerId: string,
  input: UpdateProductInput,
  files: Express.Multer.File[]
) => {
  const removeImagesList = normalizeRemoveImages(input.removeImages);

  const hasBodyUpdates =
    input.category !== undefined ||
    input.name !== undefined ||
    input.description !== undefined ||
    input.price !== undefined ||
    input.stock !== undefined ||
    input.isActive !== undefined ||
    removeImagesList.length > 0;

  if (!hasBodyUpdates && files.length === 0) {
    throw new AppError(
      'At least one field or image must be provided for update.',
      400
    );
  }

  const product = await Product.findById(productId);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  if (product.seller.toString() !== sellerId) {
    throw new AppError(
      'Forbidden: you can only update your own products.',
      403
    );
  }

  if (input.category !== undefined) {
    const categoryExists = await Category.exists({
      _id: input.category,
      isActive: true,
    });
    if (!categoryExists) {
      throw new AppError('Category not found or is inactive.', 404);
    }
    product.category = input.category as unknown as typeof product.category;
  }

  const removeSet = new Set(removeImagesList);
  const imagesToDelete = product.images.filter((img) =>
    removeSet.has(img.publicId)
  );
  const remainingImages = product.images.filter(
    (img) => !removeSet.has(img.publicId)
  );

  if (remainingImages.length + files.length > MAX_PRODUCT_IMAGES) {
    throw new AppError(
      `A product can have at most ${MAX_PRODUCT_IMAGES} images.`,
      400
    );
  }

  let newlyUploaded: CloudinaryUploadResult[] = [];
  if (files.length > 0) {
    newlyUploaded = await Promise.all(
      files.map((file) =>
        uploadBufferToCloudinary(file.buffer, PRODUCT_IMAGE_FOLDER)
      )
    );
  }

  try {
    if (input.name !== undefined) product.name = input.name.trim();
    if (input.description !== undefined) {
      product.description = input.description.trim();
    }
    if (input.price !== undefined) product.price = Number(input.price);
    if (input.stock !== undefined) product.stock = Number(input.stock);
    if (input.isActive !== undefined) {
      product.isActive = normalizeBoolean(input.isActive);
    }

    product.images = [...remainingImages, ...newlyUploaded];
    await product.save();
  } catch (error) {
    await cleanupUploadedImages(newlyUploaded);
    throw error;
  }

  if (imagesToDelete.length > 0) {
    await Promise.all(
      imagesToDelete.map((img) => deleteFromCloudinary(img.publicId))
    );
  }

  await product.populate([
    { path: 'category', select: 'name slug' },
    { path: 'seller', select: 'name sellerProfile.storeName' },
  ]);

  return product;
};

export const deleteProduct = async (
  productId: string,
  userId: string,
  userRole: UserRole
) => {
  const product = await Product.findById(productId);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  if (userRole !== 'ADMIN' && product.seller.toString() !== userId) {
    throw new AppError(
      'Forbidden: only the product owner or an admin can delete this product.',
      403
    );
  }

  if (product.images.length > 0) {
    await Promise.all(
      product.images.map((img) => deleteFromCloudinary(img.publicId))
    );
  }

  await product.deleteOne();
};
