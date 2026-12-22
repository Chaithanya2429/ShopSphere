import { buildNotificationEmailHtml, sendEmail as dispatchEmail } from '../../config/mailer.js';
import { AppError } from '../../utils/AppError.js';
import { Product } from '../products/product.model.js';
import { User } from '../users/user.model.js';
import { Notification, NotificationType } from './notification.model.js';

const LOW_STOCK_THRESHOLD = 5;

export interface NotifyUserInput {
  userId: string;
  email?: string;
  type: NotificationType;
  title: string;
  message: string;
  sendEmail?: boolean;
  link?: string;
  metadata?: Record<string, unknown>;
}

export const notifyUser = async (input: NotifyUserInput) => {
  const notification = await Notification.create({
    user: input.userId,
    type: input.type,
    title: input.title,
    message: input.message,
    ...(input.link ? { link: input.link } : {}),
    ...(input.metadata ? { metadata: input.metadata } : {}),
  });

  if (input.sendEmail) {
    let recipientEmail = input.email;
    if (!recipientEmail) {
      const user = await User.findById(input.userId).select('email');
      recipientEmail = user?.email;
    }

    if (recipientEmail) {
      await dispatchEmail({
        to: recipientEmail,
        subject: `ShopSphere: ${input.title}`,
        html: buildNotificationEmailHtml({
          title: input.title,
          message: input.message,
          link: input.link,
        }),
        text: `${input.title}\n\n${input.message}`,
      });
    }
  }

  return notification;
};

export const checkAndNotifyLowStock = async (
  productId: string
): Promise<void> => {
  const product = await Product.findById(productId).select(
    'name stock seller isActive'
  );

  if (!product || !product.isActive || product.stock > LOW_STOCK_THRESHOLD) {
    return;
  }

  const sellerId = product.seller.toString();
  const stockMessage =
    product.stock === 0
      ? `Your product "${product.name}" is now out of stock (0 units remaining).`
      : `Your product "${product.name}" is running low on stock (${product.stock} unit(s) remaining).`;

  await notifyUser({
    userId: sellerId,
    type: 'LOW_STOCK',
    title: `Low Stock Alert: ${product.name}`,
    message: stockMessage,
    sendEmail: true,
    link: `/seller/products/${product._id.toString()}`,
    metadata: {
      productId: product._id.toString(),
      stock: product.stock,
    },
  });
};

export const getUserNotifications = async (
  userId: string,
  page = 1,
  limit = 20
) => {
  const safePage = Math.max(1, page);
  const safeLimit = Math.min(Math.max(1, limit), 50);
  const skip = (safePage - 1) * safeLimit;

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find({ user: userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit),
    Notification.countDocuments({ user: userId }),
    Notification.countDocuments({ user: userId, isRead: false }),
  ]);

  return {
    notifications,
    unreadCount,
    pagination: {
      total,
      page: safePage,
      pages: Math.ceil(total / safeLimit),
      limit: safeLimit,
    },
  };
};

export const markAsRead = async (notificationId: string, userId: string) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, user: userId },
    { $set: { isRead: true } },
    { new: true }
  );

  if (!notification) {
    throw new AppError('Notification not found.', 404);
  }

  return notification;
};

export const markAllAsRead = async (userId: string) => {
  const result = await Notification.updateMany(
    { user: userId, isRead: false },
    { $set: { isRead: true } }
  );

  return { modifiedCount: result.modifiedCount };
};
