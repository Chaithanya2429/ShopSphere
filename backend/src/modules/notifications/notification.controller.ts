import { Request, Response } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/apiResponse.js';
import * as notificationService from './notification.service.js';

export const notificationIdParamSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid notification ID format'),
  }),
});

export const getNotifications = asyncHandler(async (req: Request, res: Response) => {
  const page = req.query.page ? Number(req.query.page) : 1;
  const limit = req.query.limit ? Number(req.query.limit) : 20;

  const result = await notificationService.getUserNotifications(
    req.user!.userId,
    Number.isNaN(page) ? 1 : page,
    Number.isNaN(limit) ? 20 : limit
  );

  sendResponse(res, 200, 'Notifications fetched successfully', result);
});

export const markNotificationRead = asyncHandler(
  async (req: Request, res: Response) => {
    const notification = await notificationService.markAsRead(
      req.params.id as string,
      req.user!.userId
    );

    sendResponse(res, 200, 'Notification marked as read', { notification });
  }
);

export const markAllNotificationsRead = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await notificationService.markAllAsRead(req.user!.userId);
    sendResponse(res, 200, 'All notifications marked as read', result);
  }
);
