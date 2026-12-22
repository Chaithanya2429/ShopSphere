import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const parseNumber = (val: unknown) => {
  if (val === undefined || val === null || val === '') return undefined;
  const num = Number(val);
  return Number.isNaN(num) ? val : num;
};

export const createReviewSchema = z.object({
  params: z.object({
    productId: z.string().regex(objectIdRegex, 'Invalid product ID format'),
  }),
  body: z.object({
    rating: z
      .number({
        required_error: 'Rating is required',
        invalid_type_error: 'Rating must be a number',
      })
      .int('Rating must be an integer')
      .min(1, 'Rating must be at least 1')
      .max(5, 'Rating cannot exceed 5'),
    comment: z
      .string({ required_error: 'Review comment is required' })
      .trim()
      .min(3, 'Comment must be at least 3 characters')
      .max(1000, 'Comment cannot exceed 1000 characters'),
  }),
});

export const getProductReviewsSchema = z.object({
  params: z.object({
    productId: z.string().regex(objectIdRegex, 'Invalid product ID format'),
  }),
  query: z.object({
    page: z.preprocess(parseNumber, z.number().int().min(1).optional()),
    limit: z.preprocess(parseNumber, z.number().int().min(1).max(50).optional()),
  }),
});

export const reviewIdParamSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid review ID format'),
  }),
});
