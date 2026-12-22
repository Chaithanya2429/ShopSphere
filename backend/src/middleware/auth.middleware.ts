import { Request, Response, NextFunction } from 'express';
import { User, IUserDocument, UserRole } from '../modules/users/user.model.js';
import { verifyAccessToken } from '../utils/jwt.utils.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

declare global {
  namespace Express {
    interface Request {
      user?: IUserDocument;
    }
  }
}

export const authenticate = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Authentication required. No bearer token provided.', 401);
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      throw new AppError('Authentication required. Invalid bearer token.', 401);
    }

    const decoded = verifyAccessToken(token);

    const user = await User.findById(decoded.userId);
    if (!user) {
      throw new AppError('User belonging to this token no longer exists.', 401);
    }

    if (!user.isActive) {
      throw new AppError('Your account has been deactivated. Please contact support.', 403);
    }

    req.user = user;
    next();
  }
);

export const authorize = (...roles: UserRole[]) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }

    if (!roles.includes(req.user.role)) {
      return next(
        new AppError('Forbidden: you do not have permission to access this resource.', 403)
      );
    }

    if (
      req.user.role === 'SELLER' &&
      req.user.sellerProfile?.approvalStatus !== 'APPROVED'
    ) {
      const status = req.user.sellerProfile?.approvalStatus ?? 'PENDING';
      return next(
        new AppError(
          `Forbidden: seller account is ${status}. Only APPROVED sellers can access this resource.`,
          403
        )
      );
    }

    next();
  };
};
