import crypto from 'crypto';
import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export type ComplaintStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';

export interface IComplaint {
  ticketNumber: string;
  customer: Types.ObjectId;
  subOrder?: Types.ObjectId;
  subject: string;
  description: string;
  status: ComplaintStatus;
  adminResponse?: string;
  createdAt: Date;
  updatedAt: Date;
}

export type IComplaintDocument = Document<unknown, object, IComplaint> &
  IComplaint;

const complaintSchema = new Schema<IComplaint>(
  {
    ticketNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    customer: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    subOrder: {
      type: Schema.Types.ObjectId,
      ref: 'VendorOrder',
    },
    subject: {
      type: String,
      required: [true, 'Subject is required'],
      trim: true,
      maxlength: [200, 'Subject cannot exceed 200 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    status: {
      type: String,
      enum: ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'],
      default: 'OPEN',
    },
    adminResponse: {
      type: String,
      trim: true,
      maxlength: [2000, 'Admin response cannot exceed 2000 characters'],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

complaintSchema.pre('validate', function () {
  if (!this.ticketNumber) {
    this.ticketNumber = `TKT-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  }
});

export const Complaint: Model<IComplaint> = mongoose.model<IComplaint>(
  'Complaint',
  complaintSchema
);
