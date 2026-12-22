import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export interface IWishlist {
  user: Types.ObjectId;
  products: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

export type IWishlistDocument = Document<unknown, object, IWishlist> & IWishlist;

const wishlistSchema = new Schema<IWishlist>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    products: {
      type: [
        {
          type: Schema.Types.ObjectId,
          ref: 'Product',
        },
      ],
      default: [],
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

export const Wishlist: Model<IWishlist> = mongoose.model<IWishlist>(
  'Wishlist',
  wishlistSchema
);
