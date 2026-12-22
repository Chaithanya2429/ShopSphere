import mongoose, { Document, Model, Schema } from 'mongoose';
import bcrypt from 'bcrypt';

export type UserRole = 'CUSTOMER' | 'SELLER' | 'ADMIN';
export type SellerApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface ISellerProfile {
  storeName: string;
  storeDescription: string;
  gstNumber?: string;
  approvalStatus: SellerApprovalStatus;
  rejectionReason?: string;
}

export interface IUser {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  isActive: boolean;
  refreshToken?: string | null;
  sellerProfile?: ISellerProfile;
  createdAt: Date;
  updatedAt: Date;
}

export interface IUserMethods {
  comparePassword(candidatePassword: string): Promise<boolean>;
}

export interface IUserVirtuals {
  userId: string;
}

export type IUserDocument = Document<unknown, object, IUser> &
  IUser &
  IUserMethods &
  IUserVirtuals;

type UserModelType = Model<IUser, object, IUserMethods, IUserVirtuals>;

const sellerProfileSchema = new Schema<ISellerProfile>(
  {
    storeName: {
      type: String,
      required: [true, 'Store name is required'],
      trim: true,
      maxlength: [100, 'Store name cannot exceed 100 characters'],
    },
    storeDescription: {
      type: String,
      required: [true, 'Store description is required'],
      trim: true,
      maxlength: [1000, 'Store description cannot exceed 1000 characters'],
    },
    gstNumber: {
      type: String,
      trim: true,
      uppercase: true,
    },
    approvalStatus: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      default: 'PENDING',
    },
    rejectionReason: {
      type: String,
      trim: true,
    },
  },
  { _id: false }
);

const userSchema = new Schema<IUser, UserModelType, IUserMethods, object, IUserVirtuals>(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    role: {
      type: String,
      enum: ['CUSTOMER', 'SELLER', 'ADMIN'],
      default: 'CUSTOMER',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    refreshToken: {
      type: String,
      select: false,
      default: null,
    },
    sellerProfile: {
      type: sellerProfileSchema,
      required: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.password;
        delete ret.refreshToken;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userSchema.virtual('userId').get(function () {
  return this._id.toHexString();
});

userSchema.pre('save', async function () {
  if (!this.isModified('password')) {
    return;
  }

  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

export const User = mongoose.model<IUser, UserModelType>('User', userSchema);
