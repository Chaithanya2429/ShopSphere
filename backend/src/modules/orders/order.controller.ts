import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/apiResponse.js';
import {
  IShippingAddress,
  OrderPaymentStatus,
  SubOrderStatus,
} from './order.model.js';
import * as orderService from './order.service.js';

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export const checkout = asyncHandler(async (req: Request, res: Response) => {
  const { shippingAddress } = req.body as { shippingAddress: IShippingAddress };
  const result = await orderService.checkout(req.user!.userId, shippingAddress);

  sendResponse(res, 201, 'Order created. Complete payment via Razorpay.', result);
});

export const getMyOrders = asyncHandler(async (req: Request, res: Response) => {
  const orders = await orderService.getCustomerOrders(req.user!.userId);
  sendResponse(res, 200, 'Orders fetched successfully', {
    count: orders.length,
    orders,
  });
});

export const getOrderById = asyncHandler(async (req: Request, res: Response) => {
  const result = await orderService.getOrderDetails(
    req.params.id as string,
    req.user!.userId,
    req.user!.role
  );

  if (req.query.format === 'html') {
    const { invoice } = result;
    const rowsHtml = invoice.vendorBreakdowns
      .flatMap((vendor) =>
        vendor.items.map(
          (item) => `
          <tr>
            <td>${escapeHtml(vendor.subOrderNumber)}</td>
            <td>${escapeHtml(item.name)}</td>
            <td>${item.quantity}</td>
            <td>INR ${item.price.toFixed(2)}</td>
            <td>INR ${(item.price * item.quantity).toFixed(2)}</td>
          </tr>`
        )
      )
      .join('');

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Invoice ${escapeHtml(invoice.invoiceNumber)}</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 32px; color: #222; }
    h1 { margin-bottom: 4px; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
    th, td { border: 1px solid #ddd; padding: 8px 10px; text-align: left; }
    th { background-color: #f4f4f4; }
    .total { margin-top: 16px; font-size: 1.1em; font-weight: bold; }
  </style>
</head>
<body>
  <h1>ShopSphere Invoice</h1>
  <p><strong>Invoice:</strong> ${escapeHtml(invoice.invoiceNumber)} | <strong>Order:</strong> ${escapeHtml(invoice.orderNumber)}</p>
  <p><strong>Payment Status:</strong> ${escapeHtml(invoice.paymentStatus)} | <strong>Issued:</strong> ${new Date(invoice.issuedAt).toISOString()}</p>
  <p><strong>Ship To:</strong> ${escapeHtml(invoice.shippingAddress.fullName)}, ${escapeHtml(invoice.shippingAddress.street)}, ${escapeHtml(invoice.shippingAddress.city)}, ${escapeHtml(invoice.shippingAddress.state)} ${escapeHtml(invoice.shippingAddress.postalCode)}, ${escapeHtml(invoice.shippingAddress.country)}</p>
  <table>
    <thead>
      <tr>
        <th>Sub-Order</th>
        <th>Item</th>
        <th>Qty</th>
        <th>Unit Price</th>
        <th>Line Total</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <p class="total">Total Amount: INR ${invoice.totalAmount.toFixed(2)}</p>
</body>
</html>`;

    return res.status(200).type('html').send(html);
  }

  sendResponse(res, 200, 'Order details fetched successfully', result);
});

export const cancelSubOrder = asyncHandler(async (req: Request, res: Response) => {
  const { cancellationReason } = (req.body ?? {}) as {
    cancellationReason?: string;
  };
  const result = await orderService.cancelSubOrder(
    req.params.subOrderId as string,
    req.user!.userId,
    cancellationReason
  );

  sendResponse(res, 200, 'Sub-order cancelled successfully', result);
});

export const getSellerOrders = asyncHandler(async (req: Request, res: Response) => {
  const result = await orderService.getSellerSubOrders(req.user!.userId, {
    status: req.query.status as SubOrderStatus | undefined,
    page: req.query.page ? Number(req.query.page) : undefined,
    limit: req.query.limit ? Number(req.query.limit) : undefined,
  });

  sendResponse(res, 200, 'Seller sub-orders fetched successfully', result);
});

export const updateSellerSubOrderStatus = asyncHandler(
  async (req: Request, res: Response) => {
    const { status, trackingNumber, note } = req.body as {
      status: SubOrderStatus;
      trackingNumber?: string;
      note?: string;
    };

    const subOrder = await orderService.updateSellerSubOrderStatus(
      req.params.subOrderId as string,
      req.user!.userId,
      { status, trackingNumber, note }
    );

    sendResponse(res, 200, 'Sub-order status updated successfully', { subOrder });
  }
);

export const getAdminOrders = asyncHandler(async (req: Request, res: Response) => {
  const result = await orderService.getAdminAllOrders({
    paymentStatus: req.query.paymentStatus as OrderPaymentStatus | undefined,
    page: req.query.page ? Number(req.query.page) : undefined,
    limit: req.query.limit ? Number(req.query.limit) : undefined,
  });

  sendResponse(res, 200, 'All orders fetched successfully', result);
});
