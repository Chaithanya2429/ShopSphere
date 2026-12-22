import crypto from 'crypto';
import mongoose from 'mongoose';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';
import { getHydratedCart } from '../cart/cart.service.js';
import { Product } from '../products/product.model.js';
import { UserRole } from '../users/user.model.js';
import { Payment } from '../payments/payment.model.js';
import { notifyUser } from '../notifications/notification.service.js';
import {
  createRazorpayOrder,
  initiateRazorpayRefund,
} from '../payments/payment.service.js';
import {
  IShippingAddress,
  Order,
  OrderPaymentStatus,
  SubOrderStatus,
  VendorOrder,
} from './order.model.js';

const ALLOWED_SELLER_TRANSITIONS: Partial<Record<SubOrderStatus, SubOrderStatus>> = {
  PLACED: 'CONFIRMED',
  CONFIRMED: 'PROCESSING',
  PROCESSING: 'SHIPPED',
  SHIPPED: 'DELIVERED',
};

const generateOrderNumber = (): string => {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ORD-${year}-${suffix}`;
};

const generateSubOrderNumber = (): string => {
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `SUB-${suffix}`;
};

export const checkout = async (
  customerId: string,
  shippingAddress: IShippingAddress
) => {
  const { cart, warnings } = await getHydratedCart(customerId);

  if (cart.items.length === 0) {
    throw new AppError('Your cart is empty. Add items before checking out.', 400);
  }

  if (warnings.length > 0) {
    throw new AppError(
      `Your cart was updated due to stock or availability changes: ${warnings.join(' ')}`,
      400
    );
  }

  const orderNumber = generateOrderNumber();
  const totalAmount = cart.subtotal;

  const rzpOrder = await createRazorpayOrder(totalAmount, orderNumber);

  const session = await mongoose.startSession();
  try {
    session.startTransaction();

    const order = new Order({
      orderNumber,
      customer: customerId,
      shippingAddress,
      totalAmount,
      paymentStatus: 'PENDING',
      razorpayOrderId: rzpOrder.id,
    });
    await order.save({ session });

    const subOrderDocs = cart.sellerGroups.map((group) => ({
      subOrderNumber: generateSubOrderNumber(),
      parentOrder: order._id,
      customer: customerId,
      seller: group.sellerId,
      items: group.items.map((item) => ({
        product: item.product.id,
        name: item.product.name,
        price: item.product.price,
        quantity: item.quantity,
        image: item.product.images[0]?.url ?? '',
      })),
      subTotal: group.subtotal,
      status: 'PLACED' as SubOrderStatus,
      statusHistory: [
        {
          status: 'PLACED' as SubOrderStatus,
          updatedAt: new Date(),
          note: 'Order created, awaiting payment confirmation',
        },
      ],
    }));

    const subOrders = await VendorOrder.insertMany(subOrderDocs, { session });

    const payment = new Payment({
      order: order._id,
      customer: customerId,
      razorpayOrderId: rzpOrder.id,
      amount: totalAmount,
      currency: 'INR',
      status: 'CREATED',
    });
    await payment.save({ session });

    order.payment = payment._id;
    await order.save({ session });

    await session.commitTransaction();

    return {
      order,
      subOrders,
      razorpayOrder: {
        id: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        keyId: env.RAZORPAY_KEY_ID,
      },
    };
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    throw error;
  } finally {
    await session.endSession();
  }
};

export const getCustomerOrders = async (customerId: string) => {
  const orders = await Order.find({ customer: customerId })
    .populate({
      path: 'subOrders',
      populate: {
        path: 'seller',
        select: 'name sellerProfile.storeName',
      },
    })
    .populate('payment', 'status razorpayOrderId razorpayPaymentId amount currency refundId refundedAmount')
    .sort({ createdAt: -1 });

  return orders;
};

export const getOrderDetails = async (
  orderId: string,
  userId: string,
  userRole: UserRole
) => {
  const order = await Order.findById(orderId)
    .populate('customer', 'name email')
    .populate(
      'payment',
      'status razorpayOrderId razorpayPaymentId amount currency refundId refundedAmount createdAt'
    );

  if (!order) {
    throw new AppError('Order not found.', 404);
  }

  const allSubOrders = await VendorOrder.find({ parentOrder: order._id }).populate(
    'seller',
    'name sellerProfile.storeName'
  );

  let visibleSubOrders = allSubOrders;

  if (userRole === 'CUSTOMER') {
    const customerId =
      typeof order.customer === 'object' && '_id' in order.customer
        ? (order.customer as { _id: mongoose.Types.ObjectId })._id.toString()
        : String(order.customer);

    if (customerId !== userId) {
      throw new AppError('Forbidden: you do not have access to this order.', 403);
    }
  } else if (userRole === 'SELLER') {
    visibleSubOrders = allSubOrders.filter((sub) => {
      const sellerId =
        typeof sub.seller === 'object' && '_id' in sub.seller
          ? (sub.seller as { _id: mongoose.Types.ObjectId })._id.toString()
          : String(sub.seller);
      return sellerId === userId;
    });

    if (visibleSubOrders.length === 0) {
      throw new AppError('Forbidden: you are not a seller on this order.', 403);
    }
  }

  const invoiceTotal =
    userRole === 'SELLER'
      ? Math.round(
          visibleSubOrders.reduce((sum, s) => sum + s.subTotal, 0) * 100
        ) / 100
      : order.totalAmount;

  const invoice = {
    invoiceNumber: `INV-${order.orderNumber}`,
    orderNumber: order.orderNumber,
    issuedAt: order.createdAt,
    customer: order.customer,
    shippingAddress: order.shippingAddress,
    paymentStatus: order.paymentStatus,
    currency: 'INR',
    totalAmount: invoiceTotal,
    vendorBreakdowns: visibleSubOrders.map((sub) => ({
      subOrderNumber: sub.subOrderNumber,
      seller: sub.seller,
      status: sub.status,
      trackingNumber: sub.trackingNumber ?? null,
      items: sub.items,
      subTotal: sub.subTotal,
    })),
  };

  return {
    order,
    subOrders: visibleSubOrders,
    invoice,
  };
};

export const cancelSubOrder = async (
  subOrderId: string,
  customerId: string,
  cancellationReason?: string
) => {
  const subOrder = await VendorOrder.findById(subOrderId);
  if (!subOrder) {
    throw new AppError('Sub-order not found.', 404);
  }

  if (subOrder.customer.toString() !== customerId) {
    throw new AppError('Forbidden: you can only cancel your own orders.', 403);
  }

  if (subOrder.status !== 'PLACED' && subOrder.status !== 'CONFIRMED') {
    throw new AppError(
      `Cannot cancel sub-order in ${subOrder.status} status. Only PLACED or CONFIRMED orders can be cancelled.`,
      400
    );
  }

  const parentOrder = await Order.findById(subOrder.parentOrder);
  if (!parentOrder) {
    throw new AppError('Parent order not found.', 404);
  }

  const payment = parentOrder.payment
    ? await Payment.findById(parentOrder.payment)
    : null;

  let refundId: string | undefined;

  if (parentOrder.paymentStatus === 'PAID' && payment?.razorpayPaymentId) {
    refundId = await initiateRazorpayRefund(
      payment.razorpayPaymentId,
      subOrder.subTotal,
      {
        orderNumber: parentOrder.orderNumber,
        subOrderNumber: subOrder.subOrderNumber,
        reason: cancellationReason ?? 'Cancelled by customer',
      }
    );
  }

  const session = await mongoose.startSession();
  try {
    session.startTransaction();

    if (parentOrder.paymentStatus === 'PAID') {
      for (const item of subOrder.items) {
        await Product.findByIdAndUpdate(
          item.product,
          { $inc: { stock: item.quantity } },
          { session }
        );
      }
    }

    subOrder.status = 'CANCELLED';
    if (cancellationReason) {
      subOrder.cancellationReason = cancellationReason;
    }
    subOrder.statusHistory.push({
      status: 'CANCELLED',
      updatedAt: new Date(),
      note: refundId
        ? `Cancelled by customer. Refund initiated (Refund ID: ${refundId}).`
        : cancellationReason ?? 'Cancelled by customer',
    });
    await subOrder.save({ session });

    if (refundId && payment) {
      const updatedRefunded =
        Math.round(((payment.refundedAmount ?? 0) + subOrder.subTotal) * 100) /
        100;
      payment.refundId = refundId;
      payment.refundedAmount = updatedRefunded;

      const siblingSubOrders = await VendorOrder.find({
        parentOrder: parentOrder._id,
      }).session(session);

      const allCancelled = siblingSubOrders.every(
        (s) => s._id.toString() === subOrder._id.toString() || s.status === 'CANCELLED' || s.status === 'REFUNDED'
      );

      if (allCancelled || updatedRefunded >= payment.amount) {
        payment.status = 'REFUNDED';
        parentOrder.paymentStatus = 'REFUNDED';
        await parentOrder.save({ session });
      }

      await payment.save({ session });
    }

    await session.commitTransaction();

    await Promise.allSettled([
      notifyUser({
        userId: subOrder.customer.toString(),
        type: 'ORDER_UPDATE',
        title: `Sub-Order Cancelled (${subOrder.subOrderNumber})`,
        message: refundId
          ? `Your sub-order ${subOrder.subOrderNumber} has been cancelled and a refund of INR ${subOrder.subTotal.toFixed(
              2
            )} has been initiated (Refund ID: ${refundId}).`
          : `Your sub-order ${subOrder.subOrderNumber} has been cancelled.`,
        sendEmail: true,
        link: `/orders/${parentOrder._id.toString()}`,
        metadata: {
          subOrderId: subOrder._id.toString(),
          ...(refundId ? { refundId } : {}),
        },
      }),
      notifyUser({
        userId: subOrder.seller.toString(),
        type: 'ORDER_UPDATE',
        title: `Sub-Order Cancelled (${subOrder.subOrderNumber})`,
        message: `Sub-order ${subOrder.subOrderNumber} was cancelled by the customer.`,
        sendEmail: true,
        link: `/seller/orders`,
        metadata: { subOrderId: subOrder._id.toString() },
      }),
    ]);

    return {
      subOrder,
      ...(refundId ? { refundId } : {}),
    };
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    throw error;
  } finally {
    await session.endSession();
  }
};

export const getSellerSubOrders = async (
  sellerId: string,
  query: { status?: SubOrderStatus; page?: number; limit?: number }
) => {
  const page = query.page ? Number(query.page) : 1;
  const limit = query.limit ? Math.min(Number(query.limit), 50) : 12;
  const skip = (page - 1) * limit;

  const filter: Record<string, unknown> = { seller: sellerId };
  if (query.status) {
    filter.status = query.status;
  }

  const [subOrders, total] = await Promise.all([
    VendorOrder.find(filter)
      .populate('parentOrder', 'orderNumber shippingAddress paymentStatus createdAt')
      .populate('customer', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    VendorOrder.countDocuments(filter),
  ]);

  return {
    subOrders,
    pagination: {
      total,
      page,
      pages: Math.ceil(total / limit),
      limit,
    },
  };
};

export const updateSellerSubOrderStatus = async (
  subOrderId: string,
  sellerId: string,
  input: { status: SubOrderStatus; trackingNumber?: string; note?: string }
) => {
  const subOrder = await VendorOrder.findById(subOrderId);
  if (!subOrder) {
    throw new AppError('Sub-order not found.', 404);
  }

  if (subOrder.seller.toString() !== sellerId) {
    throw new AppError(
      'Forbidden: you can only manage your own sub-orders.',
      403
    );
  }

  const parentOrder = await Order.findById(subOrder.parentOrder);
  if (!parentOrder || parentOrder.paymentStatus !== 'PAID') {
    throw new AppError(
      'Cannot update fulfillment status until the order payment is verified.',
      400
    );
  }

  const expectedNextStatus = ALLOWED_SELLER_TRANSITIONS[subOrder.status];
  if (!expectedNextStatus || expectedNextStatus !== input.status) {
    throw new AppError(
      `Invalid status transition from ${subOrder.status} to ${input.status}.${
        expectedNextStatus ? ` Expected next status: ${expectedNextStatus}.` : ''
      }`,
      400
    );
  }

  subOrder.status = input.status;
  if (input.trackingNumber) {
    subOrder.trackingNumber = input.trackingNumber;
  }
  subOrder.statusHistory.push({
    status: input.status,
    updatedAt: new Date(),
    ...(input.note ? { note: input.note } : {}),
  });

  await subOrder.save();

  await notifyUser({
    userId: subOrder.customer.toString(),
    type: 'ORDER_UPDATE',
    title: `Order Status Updated: ${input.status} (${subOrder.subOrderNumber})`,
    message: `Your sub-order ${subOrder.subOrderNumber} is now ${input.status}.${
      subOrder.trackingNumber
        ? ` Tracking Number: ${subOrder.trackingNumber}.`
        : ''
    }`,
    sendEmail: true,
    link: `/orders/${parentOrder._id.toString()}`,
    metadata: {
      subOrderId: subOrder._id.toString(),
      status: input.status,
      ...(subOrder.trackingNumber
        ? { trackingNumber: subOrder.trackingNumber }
        : {}),
    },
  }).catch((err) => console.error('Order status notification failed:', err));

  return subOrder;
};

export const getAdminAllOrders = async (query: {
  paymentStatus?: OrderPaymentStatus;
  page?: number;
  limit?: number;
}) => {
  const page = query.page ? Number(query.page) : 1;
  const limit = query.limit ? Math.min(Number(query.limit), 50) : 20;
  const skip = (page - 1) * limit;

  const filter: Record<string, unknown> = {};
  if (query.paymentStatus) {
    filter.paymentStatus = query.paymentStatus;
  }

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('customer', 'name email')
      .populate('payment', 'status razorpayOrderId razorpayPaymentId amount currency refundId refundedAmount')
      .populate({
        path: 'subOrders',
        populate: { path: 'seller', select: 'name sellerProfile.storeName' },
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Order.countDocuments(filter),
  ]);

  return {
    orders,
    pagination: {
      total,
      page,
      pages: Math.ceil(total / limit),
      limit,
    },
  };
};
