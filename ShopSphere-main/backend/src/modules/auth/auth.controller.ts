import { CookieOptions, Request, Response } from 'express';
import { env } from '../../config/env.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/apiResponse.js';
import * as authService from './auth.service.js';

const REFRESH_COOKIE_NAME = 'refreshToken';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const getRefreshCookieOptions = (): CookieOptions => ({
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge: SEVEN_DAYS_MS,
  path: '/',
});

const getClearCookieOptions = (): CookieOptions => ({
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/',
});

export const register = asyncHandler(async (req: Request, res: Response) => {
  const user = await authService.registerCustomer(req.body);
  sendResponse(res, 201, 'Customer registered successfully', { user });
});

export const registerSeller = asyncHandler(async (req: Request, res: Response) => {
  const user = await authService.registerSeller(req.body);
  sendResponse(
    res,
    201,
    'Seller registered successfully. Account is pending admin approval.',
    { user }
  );
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { accessToken, refreshToken, user } = await authService.loginUser(req.body);

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());

  sendResponse(res, 200, 'Login successful', { accessToken, user });
});

export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const incomingToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
  const { accessToken, refreshToken } = await authService.refreshAccessToken(incomingToken);

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());

  sendResponse(res, 200, 'Access token refreshed successfully', { accessToken });
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  const incomingToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
  await authService.logoutUser(incomingToken);

  res.clearCookie(REFRESH_COOKIE_NAME, getClearCookieOptions());

  sendResponse(res, 200, 'Logged out successfully');
});

export const getMe = asyncHandler(async (req: Request, res: Response) => {
  const user = authService.sanitizeUser(req.user!);
  sendResponse(res, 200, 'User profile fetched successfully', { user });
});
