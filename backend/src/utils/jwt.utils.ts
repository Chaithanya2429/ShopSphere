import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { UserRole } from '../modules/users/user.model.js';
import { AppError } from './AppError.js';

export interface TokenPayload {
  userId: string;
  role: UserRole;
}

const isTokenPayload = (decoded: unknown): decoded is TokenPayload => {
  return (
    typeof decoded === 'object' &&
    decoded !== null &&
    'userId' in decoded &&
    typeof (decoded as TokenPayload).userId === 'string' &&
    'role' in decoded &&
    typeof (decoded as TokenPayload).role === 'string'
  );
};

export const generateAccessToken = (payload: TokenPayload): string => {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
};

export const generateRefreshToken = (payload: TokenPayload): string => {
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
};

export const verifyAccessToken = (token: string): TokenPayload => {
  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET);
    if (!isTokenPayload(decoded)) {
      throw new AppError('Invalid access token payload', 401);
    }
    return { userId: decoded.userId, role: decoded.role };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError('Invalid or expired access token', 401);
  }
};

export const verifyRefreshToken = (token: string): TokenPayload => {
  try {
    const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET);
    if (!isTokenPayload(decoded)) {
      throw new AppError('Invalid refresh token payload', 401);
    }
    return { userId: decoded.userId, role: decoded.role };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError('Invalid or expired refresh token', 401);
  }
};
