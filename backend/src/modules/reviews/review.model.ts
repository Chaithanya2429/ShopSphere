import mongoose, { Document, Model, Schema, Types } from 'mongoose';
import { Product } from '../products/product.model.js';

export interface IReview {
  product: Types.ObjectId;
  customer: Types.ObjectId;
  subOrder: Types.ObjectId;
  rating: number;
  comment: string;
  createdAt: Date;
  updatedAt: Date;
}

export type IReviewDocument = Document<unknown, object, IReview> & IReview;

interface ReviewModelType extends Model<IReview> {
  calcAverageRatings(productId: Types.ObjectId): Promise<void>;
}

const reviewSchema = new Schema<IReview, ReviewModelType>(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Product is required'],
      index: true,
    },
    customer: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Customer is required'],
    },
    subOrder: {
      type: Schema.Types.ObjectId,
      ref: 'VendorOrder',
      required: [true, 'Verified sub-order is required'],
    },
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: [1, 'Rating must be at least 1'],
      max: [5, 'Rating cannot exceed 5'],
      validate: {
        validator: Number.isInteger,
        message: 'Rating must be an integer between 1 and 5',
      },
    },
    comment: {
      type: String,
      required: [true, 'Review comment is required'],
      trim: true,
      maxlength: [1000, 'Comment cannot exceed 1000 characters'],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

reviewSchema.index({ product: 1, customer: 1 }, { unique: true });

reviewSchema.statics.calcAverageRatings = async function (
  productId: Types.ObjectId
): Promise<void> {
  const stats = await this.aggregate<{
    _id: Types.ObjectId;
    nRatings: number;
    avgRating: number;
  }>([
    { $match: { product: productId } },
    {
      $group: {
        _id: '$product',
        nRatings: { $sum: 1 },
        avgRating: { $avg: '$rating' },
      },
    },
  ]);

  if (stats.length > 0) {
    await Product.findByIdAndUpdate(productId, {
      ratingsAverage: Math.round(stats[0].avgRating * 10) / 10,
      ratingsCount: stats[0].nRatings,
    });
  } else {
    await Product.findByIdAndUpdate(productId, {
      ratingsAverage: 0,
      ratingsCount: 0,
    });
  }
};

reviewSchema.post('save', async function () {
  await (this.constructor as ReviewModelType).calcAverageRatings(this.product);
});

reviewSchema.post('findOneAndDelete', async function (doc: IReviewDocument | null) {
  if (doc) {
    await (doc.constructor as ReviewModelType).calcAverageRatings(doc.product);
  }
});

export const Review = mongoose.model<IReview, ReviewModelType>(
  'Review',
  reviewSchema
);
