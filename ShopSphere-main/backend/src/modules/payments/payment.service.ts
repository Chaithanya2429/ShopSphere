import crypto from 'crypto';
import mongoose from 'mongoose';
import { env } from '../../config/env.js';
import { razorpay } from '../../config/razorpay.js';
import { AppError } from '../../utils/AppError.js';
import { Cart } from '../cart/cart.model.js';
import { Order, VendorOrder } from '../orders/order.model.js';
import { Product } from '../products/product.model.js';
import {
  checkAndNotifyLowStock,
  notifyUser,
} from '../notifications/notification.service.js';
import { IPaymentDocument, Payment } from './payment.model.js';

export interface VerifyPaymentInput {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}

const safeCompareHex = (a: string, b: string): boolean => {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

export const createRazorpayOrder = async (
  amountInInr: number,
  receipt: string
) => {
  try {
    const order = await razorpay.orders.create({
      amount: Math.round(amountInInr * 100),
      currency: 'INR',
      receipt,
    });
    return order;
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'Failed to create Razorpay order';
    throw new AppError(`Razorpay error: ${message}`, 502);
  }
};

export const verifyPaymentSignature = (
  razorpayOrderId: string,
  razorpayPaymentId: string,
  razorpaySignature: string
): boolean => {
  const expectedSignature = crypto
    .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  return safeCompareHex(expectedSignature, razorpaySignature);
};

export const initiateRazorpayRefund = async (
  razorpayPaymentId: string,
  amountInInr: number,
  notes?: Record<string, string>
): Promise<string> => {
  try {
    const refund = await razorpay.payments.refund(razorpayPaymentId, {
      amount: Math.round(amountInInr * 100),
      ...(notes ? { notes } : {}),
    });
    return refund.id;
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'Failed to initiate Razorpay refund';
    throw new AppError(`Razorpay refund error: ${message}`, 502);
  }
};

const executeCaptureTransaction = async (
  payment: IPaymentDocument,
  razorpayPaymentId: string,
  razorpaySignature?: string
) => {
  const session = await mongoose.startSession();
  let oversoldProductName: string | null = null;

  try {
    session.startTransaction();

    const order = await Order.findById(payment.order).session(session);
    if (!order) {
      throw new AppError('Parent order not found.', 404);
    }

    const subOrders = await VendorOrder.find({ parentOrder: order._id }).session(
      session
    );

    for (const subOrder of subOrders) {
      for (const item of subOrder.items) {
        const updatedProduct = await Product.findOneAndUpdate(
          {
            _id: item.product,
            isActive: true,
            stock: { $gte: item.quantity },
          },
          { $inc: { stock: -item.quantity } },
          { new: true, session }
        );

        if (!updatedProduct) {
          oversoldProductName = item.name;
          break;
        }
      }
      if (oversoldProductName) break;
    }

    if (oversoldProductName) {
      await session.abortTransaction();
      throw new AppError(
        `Insufficient stock for ${oversoldProductName} during checkout.`,
        409
      );
    }

    payment.status = 'CAPTURED';
    payment.razorpayPaymentId = razorpayPaymentId;
    if (razorpaySignature) {
      payment.razorpaySignature = razorpaySignature;
    }
    await payment.save({ session });

    order.paymentStatus = 'PAID';
    await order.save({ session });

    await Cart.findOneAndUpdate(
      { user: payment.customer },
      { $set: { items: [] } },
      { session }
    );

    await session.commitTransaction();

    const productIds = Array.from(
      new Set(
        subOrders.flatMap((sub) =>
          sub.items.map((item) => item.product.toString())
        )
      )
    );

    await Promise.allSettled([
      ...productIds.map((pid) => checkAndNotifyLowStock(pid)),
      notifyUser({
        userId: payment.customer.toString(),
        type: 'ORDER_UPDATE',
        title: `Order Confirmed (${order.orderNumber})`,
        message: `Your payment of INR ${order.totalAmount.toFixed(
          2
        )} was verified and your order ${order.orderNumber} is confirmed.`,
        sendEmail: true,
        link: `/orders/${order._id.toString()}`,
        metadata: { orderId: order._id.toString(), orderNumber: order.orderNumber },
      }),
      ...subOrders.map((sub) =>
        notifyUser({
          userId: sub.seller.toString(),
          type: 'ORDER_UPDATE',
          title: `New Order Received (${sub.subOrderNumber})`,
          message: `You received a new paid sub-order ${sub.subOrderNumber} worth INR ${sub.subTotal.toFixed(
            2
          )}.`,
          sendEmail: true,
          link: `/seller/orders`,
          metadata: {
            subOrderId: sub._id.toString(),
            subOrderNumber: sub.subOrderNumber,
          },
        })
      ),
    ]);

    return { order, subOrders, payment };
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    if (oversoldProductName) {
      let refundId: string | undefined;
      try {
        refundId = await initiateRazorpayRefund(
          razorpayPaymentId,
          payment.amount,
          { reason: `Concurrent oversell for ${oversoldProductName}` }
        );
      } catch (refundErr) {
        console.error('Automatic oversell refund failed:', refundErr);
      }

      await Payment.findByIdAndUpdate(payment._id, {
        status: refundId ? 'REFUNDED' : 'FAILED',
        razorpayPaymentId,
        ...(refundId ? { refundId, refundedAmount: payment.amount } : {}),
        failureReason: `Concurrent oversell for ${oversoldProductName}`,
      });

      await Order.findByIdAndUpdate(payment.order, {
        paymentStatus: refundId ? 'REFUNDED' : 'FAILED',
      });

      throw new AppError(
        `Insufficient stock for ${oversoldProductName}. ${
          refundId
            ? `Automatic refund initiated (Refund ID: ${refundId}).`
            : 'Order aborted due to insufficient stock.'
        }`,
        409
      );
    }

    throw error;
  } finally {
    await session.endSession();
  }
};

export const verifyAndCapturePayment = async (
  customerId: string,
  input: VerifyPaymentInput
) => {
  const isValid = verifyPaymentSignature(
    input.razorpayOrderId,
    input.razorpayPaymentId,
    input.razorpaySignature
  );

  if (!isValid) {
    throw new AppError('Invalid payment signature. Verification failed.', 400);
  }

  const payment = await Payment.findOne({
    razorpayOrderId: input.razorpayOrderId,
  });

  if (!payment) {
    throw new AppError('Payment record not found.', 404);
  }

  if (payment.customer.toString() !== customerId) {
    throw new AppError('Forbidden: this payment does not belong to you.', 403);
  }

  if (payment.status === 'CAPTURED') {
    const [order, subOrders] = await Promise.all([
      Order.findById(payment.order),
      VendorOrder.find({ parentOrder: payment.order }),
    ]);
    return { order, subOrders, payment };
  }

  if (payment.status === 'FAILED' || payment.status === 'REFUNDED') {
    throw new AppError(
      `Payment cannot be verified because its status is ${payment.status}.`,
      400
    );
  }

  return executeCaptureTransaction(
    payment,
    input.razorpayPaymentId,
    input.razorpaySignature
  );
};

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        error_description?: string;
        error_reason?: string;
      };
    };
  };
}

export const handleRazorpayWebhook = async (
  rawBody: Buffer,
  signatureHeader?: string
) => {
  if (!signatureHeader) {
    throw new AppError('Missing x-razorpay-signature header.', 400);
  }

  const expectedSignature = crypto
    .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex');

  if (!safeCompareHex(expectedSignature, signatureHeader)) {
    throw new AppError('Invalid webhook signature.', 400);
  }

  let event: RazorpayWebhookPayload;
  try {
    event = JSON.parse(rawBody.toString('utf8')) as RazorpayWebhookPayload;
  } catch {
    throw new AppError('Invalid JSON webhook payload.', 400);
  }

  const eventType = event.event;
  const paymentEntity = event.payload?.payment?.entity;

  if (!paymentEntity?.order_id) {
    return { received: true, ignored: true };
  }

  const payment = await Payment.findOne({
    razorpayOrderId: paymentEntity.order_id,
  });

  if (!payment) {
    return { received: true, ignored: true };
  }

  if (eventType === 'payment.captured') {
    if (payment.status === 'CAPTURED') {
      return { received: true, alreadyProcessed: true };
    }

    if (payment.status === 'CREATED' && paymentEntity.id) {
      await executeCaptureTransaction(payment, paymentEntity.id);
    }

    return { received: true, event: eventType };
  }

  if (eventType === 'payment.failed') {
    if (payment.status === 'CAPTURED' || payment.status === 'REFUNDED') {
      return { received: true, alreadyProcessed: true };
    }

    if (payment.status !== 'FAILED') {
      payment.status = 'FAILED';
      if (paymentEntity.id) {
        payment.razorpayPaymentId = paymentEntity.id;
      }
      payment.failureReason =
        paymentEntity.error_description ||
        paymentEntity.error_reason ||
        'Payment failed';
      await payment.save();

      await Order.findByIdAndUpdate(payment.order, {
        paymentStatus: 'FAILED',
      });
    }

    return { received: true, event: eventType };
  }

  return { received: true, event: eventType ?? 'unhandled' };
};
