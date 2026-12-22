import crypto from 'crypto';
import { User, IUserDocument } from '../users/user.model.js';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from '../../utils/jwt.utils.js';
import { AppError } from '../../utils/AppError.js';
import {
  LoginInput,
  RegisterInput,
  RegisterSellerInput,
} from './auth.validator.js';

const hashToken = (token: string): string => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

export const sanitizeUser = (user: IUserDocument) => {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    ...(user.role === 'SELLER' && user.sellerProfile
      ? { sellerProfile: user.sellerProfile }
      : {}),
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
};

export const registerCustomer = async (input: RegisterInput) => {
  const email = input.email.trim().toLowerCase();
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const user = await User.create({
    name: input.name.trim(),
    email,
    password: input.password,
    role: 'CUSTOMER',
  });

  return sanitizeUser(user);
};

export const registerSeller = async (input: RegisterSellerInput) => {
  const email = input.email.trim().toLowerCase();
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const user = await User.create({
    name: input.name.trim(),
    email,
    password: input.password,
    role: 'SELLER',
    sellerProfile: {
      storeName: input.storeName.trim(),
      storeDescription: input.storeDescription.trim(),
      ...(input.gstNumber ? { gstNumber: input.gstNumber.trim() } : {}),
      approvalStatus: 'PENDING',
    },
  });

  return sanitizeUser(user);
};

export const loginUser = async (input: LoginInput) => {
  const email = input.email.trim().toLowerCase();
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(input.password))) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Please contact support.', 403);
  }

  const payload = { userId: user._id.toString(), role: user.role };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  user.refreshToken = hashToken(refreshToken);
  await user.save({ validateBeforeSave: false });

  return {
    accessToken,
    refreshToken,
    user: sanitizeUser(user),
  };
};

export const refreshAccessToken = async (incomingRefreshToken?: string) => {
  if (!incomingRefreshToken) {
    throw new AppError('Refresh token is missing.', 401);
  }

  const decoded = verifyRefreshToken(incomingRefreshToken);

  const user = await User.findById(decoded.userId).select('+refreshToken');
  if (!user) {
    throw new AppError('User belonging to this token no longer exists.', 401);
  }

  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Please contact support.', 403);
  }

  const incomingHash = hashToken(incomingRefreshToken);
  if (!user.refreshToken || user.refreshToken !== incomingHash) {
    // Invalidate stored refresh token on reuse/mismatch
    user.refreshToken = null;
    await user.save({ validateBeforeSave: false });
    throw new AppError('Invalid or revoked refresh token.', 401);
  }

  const payload = { userId: user._id.toString(), role: user.role };
  const accessToken = generateAccessToken(payload);
  const newRefreshToken = generateRefreshToken(payload);

  user.refreshToken = hashToken(newRefreshToken);
  await user.save({ validateBeforeSave: false });

  return {
    accessToken,
    refreshToken: newRefreshToken,
  };
};

export const logoutUser = async (incomingRefreshToken?: string) => {
  if (!incomingRefreshToken) {
    return;
  }

  const tokenHash = hashToken(incomingRefreshToken);
  await User.findOneAndUpdate(
    { refreshToken: tokenHash },
    { $set: { refreshToken: null } }
  );
};
