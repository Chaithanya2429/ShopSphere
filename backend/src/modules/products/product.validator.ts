import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const parseNumber = (val: unknown) => {
  if (val === undefined || val === null || val === '') return undefined;
  const num = Number(val);
  return Number.isNaN(num) ? val : num;
};

const parseBoolean = (val: unknown) => {
  if (val === undefined || val === null || val === '') return undefined;
  if (typeof val === 'boolean') return val;
  if (val === 'true') return true;
  if (val === 'false') return false;
  return val;
};

const parseStringArray = (val: unknown) => {
  if (val === undefined || val === null || val === '') return undefined;
  if (Array.isArray(val)) return val;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (trimmed.startsWith('[')) {
      try {
        const parsed: unknown = JSON.parse(trimmed);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        return val;
      }
    }
    return [trimmed];
  }
  return val;
};

export const createProductSchema = z.object({
  body: z.object({
    category: z
      .string({ required_error: 'Category ID is required' })
      .regex(objectIdRegex, 'Invalid category ID format'),
    name: z
      .string({ required_error: 'Product name is required' })
      .trim()
      .min(2, 'Product name must be at least 2 characters')
      .max(200, 'Product name cannot exceed 200 characters'),
    description: z
      .string({ required_error: 'Product description is required' })
      .trim()
      .min(10, 'Product description must be at least 10 characters')
      .max(5000, 'Product description cannot exceed 5000 characters'),
    price: z.preprocess(
      parseNumber,
      z
        .number({
          required_error: 'Price is required',
          invalid_type_error: 'Price must be a valid number',
        })
        .min(0, 'Price cannot be negative')
    ),
    stock: z.preprocess(
      parseNumber,
      z
        .number({
          required_error: 'Stock is required',
          invalid_type_error: 'Stock must be a valid integer',
        })
        .int('Stock must be an integer')
        .min(0, 'Stock cannot be negative')
    ),
    isActive: z.preprocess(parseBoolean, z.boolean().optional()),
  }),
});

export const updateProductSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid product ID format'),
  }),
  body: z.object({
    category: z
      .string()
      .regex(objectIdRegex, 'Invalid category ID format')
      .optional(),
    name: z
      .string()
      .trim()
      .min(2, 'Product name must be at least 2 characters')
      .max(200, 'Product name cannot exceed 200 characters')
      .optional(),
    description: z
      .string()
      .trim()
      .min(10, 'Product description must be at least 10 characters')
      .max(5000, 'Product description cannot exceed 5000 characters')
      .optional(),
    price: z.preprocess(
      parseNumber,
      z
        .number({ invalid_type_error: 'Price must be a valid number' })
        .min(0, 'Price cannot be negative')
        .optional()
    ),
    stock: z.preprocess(
      parseNumber,
      z
        .number({ invalid_type_error: 'Stock must be a valid integer' })
        .int('Stock must be an integer')
        .min(0, 'Stock cannot be negative')
        .optional()
    ),
    isActive: z.preprocess(parseBoolean, z.boolean().optional()),
    removeImages: z.preprocess(
      parseStringArray,
      z.array(z.string().trim().min(1)).optional()
    ),
  }),
});

export const productIdParamSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid product ID format'),
  }),
});

export const listProductsQuerySchema = z.object({
  query: z
    .object({
      search: z.string().trim().optional(),
      category: z.string().trim().optional(),
      seller: z
        .string()
        .regex(objectIdRegex, 'Invalid seller ID format')
        .optional(),
      minPrice: z.preprocess(
        parseNumber,
        z
          .number({ invalid_type_error: 'minPrice must be a valid number' })
          .min(0, 'minPrice cannot be negative')
          .optional()
      ),
      maxPrice: z.preprocess(
        parseNumber,
        z
          .number({ invalid_type_error: 'maxPrice must be a valid number' })
          .min(0, 'maxPrice cannot be negative')
          .optional()
      ),
      inStock: z.enum(['true', 'false']).optional(),
      sort: z
        .enum(['price_asc', 'price_desc', 'newest', 'rating'])
        .optional(),
      page: z.preprocess(
        parseNumber,
        z
          .number({ invalid_type_error: 'page must be an integer' })
          .int('page must be an integer')
          .min(1, 'page must be at least 1')
          .optional()
      ),
      limit: z.preprocess(
        parseNumber,
        z
          .number({ invalid_type_error: 'limit must be an integer' })
          .int('limit must be an integer')
          .min(1, 'limit must be at least 1')
          .max(50, 'limit cannot exceed 50')
          .optional()
      ),
    })
    .refine(
      (q) =>
        q.minPrice === undefined ||
        q.maxPrice === undefined ||
        q.minPrice <= q.maxPrice,
      {
        message: 'minPrice cannot be greater than maxPrice',
        path: ['minPrice'],
      }
    ),
});
