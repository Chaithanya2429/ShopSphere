import { Request, Response } from 'express';
import { z } from 'zod';
import { AppError } from '../../utils/AppError.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/apiResponse.js';
import { VendorOrder } from '../orders/order.model.js';
import { notifyUser } from '../notifications/notification.service.js';
import { Complaint, ComplaintStatus } from './complaint.model.js';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const parseNumber = (val: unknown) => {
  if (val === undefined || val === null || val === '') return undefined;
  const num = Number(val);
  return Number.isNaN(num) ? val : num;
};

export const createComplaintSchema = z.object({
  body: z.object({
    subOrder: z
      .string()
      .regex(objectIdRegex, 'Invalid sub-order ID format')
      .optional(),
    subject: z
      .string({ required_error: 'Subject is required' })
      .trim()
      .min(3, 'Subject must be at least 3 characters')
      .max(200),
    description: z
      .string({ required_error: 'Description is required' })
      .trim()
      .min(10, 'Description must be at least 10 characters')
      .max(2000),
  }),
});

export const resolveComplaintSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid complaint ID format'),
  }),
  body: z.object({
    status: z.enum(['IN_PROGRESS', 'RESOLVED', 'CLOSED'], {
      required_error: 'Status is required',
    }),
    adminResponse: z
      .string()
      .trim()
      .min(3, 'Admin response must be at least 3 characters')
      .max(2000)
      .optional(),
  }),
});

export const adminComplaintsQuerySchema = z.object({
  query: z.object({
    status: z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']).optional(),
    page: z.preprocess(parseNumber, z.number().int().min(1).optional()),
    limit: z.preprocess(parseNumber, z.number().int().min(1).max(50).optional()),
  }),
});

export const createComplaint = asyncHandler(async (req: Request, res: Response) => {
  const customerId = req.user!.userId;
  const { subOrder, subject, description } = req.body as {
    subOrder?: string;
    subject: string;
    description: string;
  };

  if (subOrder) {
    const subOrderDoc = await VendorOrder.findById(subOrder);
    if (!subOrderDoc) {
      throw new AppError('Referenced sub-order not found.', 404);
    }
    if (subOrderDoc.customer.toString() !== customerId) {
      throw new AppError(
        'Forbidden: you can only file complaints for your own orders.',
        403
      );
    }
  }

  const complaint = await Complaint.create({
    customer: customerId,
    ...(subOrder ? { subOrder } : {}),
    subject: subject.trim(),
    description: description.trim(),
  });

  sendResponse(res, 201, 'Support ticket created successfully', { complaint });
});

export const getMyComplaints = asyncHandler(async (req: Request, res: Response) => {
  const complaints = await Complaint.find({ customer: req.user!.userId })
    .populate('subOrder', 'subOrderNumber status subTotal')
    .sort({ createdAt: -1 });

  sendResponse(res, 200, 'Support tickets fetched successfully', {
    count: complaints.length,
    complaints,
  });
});

export const getAdminComplaints = asyncHandler(
  async (req: Request, res: Response) => {
    const status = req.query.status as ComplaintStatus | undefined;
    const page = req.query.page ? Number(req.query.page) : 1;
    const limit = req.query.limit ? Math.min(Number(req.query.limit), 50) : 20;
    const skip = (page - 1) * limit;

    const filter: Record<string, unknown> = {};
    if (status) {
      filter.status = status;
    }

    const [complaints, total] = await Promise.all([
      Complaint.find(filter)
        .populate('customer', 'name email')
        .populate('subOrder', 'subOrderNumber status subTotal')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Complaint.countDocuments(filter),
    ]);

    sendResponse(res, 200, 'Support tickets fetched successfully', {
      complaints,
      pagination: {
        total,
        page,
        pages: Math.ceil(total / limit),
        limit,
      },
    });
  }
);

export const resolveComplaint = asyncHandler(
  async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const { status, adminResponse } = req.body as {
      status: Exclude<ComplaintStatus, 'OPEN'>;
      adminResponse?: string;
    };

    const complaint = await Complaint.findById(id);
    if (!complaint) {
      throw new AppError('Support ticket not found.', 404);
    }

    complaint.status = status;
    if (adminResponse !== undefined) {
      complaint.adminResponse = adminResponse.trim();
    }
    await complaint.save();

    await notifyUser({
      userId: complaint.customer.toString(),
      type: 'COMPLAINT_UPDATE',
      title: `Ticket ${complaint.ticketNumber} Updated (${status})`,
      message: `Your support ticket "${complaint.subject}" is now ${status}.${
        complaint.adminResponse ? ` Response: ${complaint.adminResponse}` : ''
      }`,
      sendEmail: true,
      link: `/support/tickets/${complaint._id.toString()}`,
      metadata: {
        complaintId: complaint._id.toString(),
        ticketNumber: complaint.ticketNumber,
        status,
      },
    }).catch((err) => console.error('Complaint notification failed:', err));

    sendResponse(res, 200, 'Support ticket updated successfully', {
      complaint,
    });
  }
);
