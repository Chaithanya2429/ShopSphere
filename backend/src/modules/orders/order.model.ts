import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export type OrderPaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';

export type SubOrderStatus =
  | 'PLACED'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'REFUND_REQUESTED'
  | 'REFUNDED';

export interface IShippingAddress {
  fullName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface IOrder {
  orderNumber: string;
  customer: Types.ObjectId;
  shippingAddress: IShippingAddress;
  totalAmount: number;
  paymentStatus: OrderPaymentStatus;
  razorpayOrderId?: string;
  payment?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export type IOrderDocument = Document<unknown, object, IOrder> & IOrder;

export interface IVendorOrderItem {
  product: Types.ObjectId;
  name: string;
  price: number;
  quantity: number;
  image: string;
}

export interface IStatusHistoryEntry {
  status: SubOrderStatus;
  updatedAt: Date;
  note?: string;
}

export interface IVendorOrder {
  subOrderNumber: string;
  parentOrder: Types.ObjectId;
  customer: Types.ObjectId;
  seller: Types.ObjectId;
  items: IVendorOrderItem[];
  subTotal: number;
  status: SubOrderStatus;
  trackingNumber?: string;
  cancellationReason?: string;
  statusHistory: IStatusHistoryEntry[];
  createdAt: Date;
  updatedAt: Date;
}

export type IVendorOrderDocument = Document<unknown, object, IVendorOrder> &
  IVendorOrder;

const shippingAddressSchema = new Schema<IShippingAddress>(
  {
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    street: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    postalCode: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const orderSchema = new Schema<IOrder>(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    customer: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    shippingAddress: {
      type: shippingAddressSchema,
      required: true,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    paymentStatus: {
      type: String,
      enum: ['PENDING', 'PAID', 'FAILED', 'REFUNDED'],
      default: 'PENDING',
    },
    razorpayOrderId: {
      type: String,
      index: true,
    },
    payment: {
      type: Schema.Types.ObjectId,
      ref: 'Payment',
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.__v;
        return ret;
      },
    },
    toObject: { virtuals: true },
  }
);

orderSchema.virtual('subOrders', {
  ref: 'VendorOrder',
  localField: '_id',
  foreignField: 'parentOrder',
});

const vendorOrderItemSchema = new Schema<IVendorOrderItem>(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    name: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    image: { type: String, default: '' },
  },
  { _id: false }
);

const statusHistorySchema = new Schema<IStatusHistoryEntry>(
  {
    status: {
      type: String,
      enum: [
        'PLACED',
        'CONFIRMED',
        'PROCESSING',
        'SHIPPED',
        'DELIVERED',
        'CANCELLED',
        'REFUND_REQUESTED',
        'REFUNDED',
      ],
      required: true,
    },
    updatedAt: { type: Date, default: Date.now },
    note: { type: String, trim: true },
  },
  { _id: false }
);

const vendorOrderSchema = new Schema<IVendorOrder>(
  {
    subOrderNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    parentOrder: {
      type: Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      index: true,
    },
    customer: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    seller: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    items: {
      type: [vendorOrderItemSchema],
      required: true,
    },
    subTotal: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: [
        'PLACED',
        'CONFIRMED',
        'PROCESSING',
        'SHIPPED',
        'DELIVERED',
        'CANCELLED',
        'REFUND_REQUESTED',
        'REFUNDED',
      ],
      default: 'PLACED',
    },
    trackingNumber: {
      type: String,
      trim: true,
    },
    cancellationReason: {
      type: String,
      trim: true,
    },
    statusHistory: {
      type: [statusHistorySchema],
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

export const Order: Model<IOrder> = mongoose.model<IOrder>('Order', orderSchema);
export const VendorOrder: Model<IVendorOrder> = mongoose.model<IVendorOrder>(
  'VendorOrder',
  vendorOrderSchema
);
