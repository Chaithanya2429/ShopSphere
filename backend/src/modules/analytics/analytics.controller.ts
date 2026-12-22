import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/apiResponse.js';
import * as analyticsService from './analytics.service.js';

export const getCustomerDashboard = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await analyticsService.getCustomerAnalytics(req.user!.userId);
    sendResponse(res, 200, 'Customer analytics fetched successfully', data);
  }
);

export const getSellerDashboard = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await analyticsService.getSellerAnalytics(req.user!.userId);
    sendResponse(res, 200, 'Seller analytics fetched successfully', data);
  }
);

export const getAdminDashboard = asyncHandler(
  async (_req: Request, res: Response) => {
    const data = await analyticsService.getAdminAnalytics();
    sendResponse(res, 200, 'Admin analytics fetched successfully', data);
  }
);
