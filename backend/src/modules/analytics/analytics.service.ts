import mongoose from 'mongoose';
import { Order, VendorOrder } from '../orders/order.model.js';
import { Product } from '../products/product.model.js';
import { User } from '../users/user.model.js';

const getSixMonthsAgoDate = (): Date => {
  const date = new Date();
  date.setMonth(date.getMonth() - 5);
  date.setDate(1);
  date.setHours(0, 0, 0, 0);
  return date;
};

const roundCurrency = (amount: number): number => Math.round(amount * 100) / 100;

const buildMonthlyTrendStages = (amountField: string) => [
  {
    $group: {
      _id: {
        year: { $year: '$createdAt' },
        month: { $month: '$createdAt' },
      },
      revenue: { $sum: amountField },
      orders: { $sum: 1 },
    },
  },
  { $sort: { '_id.year': 1 as const, '_id.month': 1 as const } },
  {
    $project: {
      _id: 0,
      month: {
        $concat: [
          { $toString: '$_id.year' },
          '-',
          {
            $cond: [
              { $lt: ['$_id.month', 10] },
              { $concat: ['0', { $toString: '$_id.month' }] },
              { $toString: '$_id.month' },
            ],
          },
        ],
      },
      revenue: { $round: ['$revenue', 2] },
      orders: 1,
    },
  },
];

export const getCustomerAnalytics = async (customerId: string) => {
  const customerObjectId = new mongoose.Types.ObjectId(customerId);

  const [result] = await Order.aggregate<{
    totals: Array<{ totalOrders: number; totalSpent: number }>;
    pending: Array<{ count: number }>;
    completed: Array<{ count: number }>;
  }>([
    { $match: { customer: customerObjectId } },
    {
      $lookup: {
        from: 'vendororders',
        localField: '_id',
        foreignField: 'parentOrder',
        as: 'subOrders',
      },
    },
    {
      $facet: {
        totals: [
          {
            $group: {
              _id: null,
              totalOrders: { $sum: 1 },
              totalSpent: {
                $sum: {
                  $cond: [
                    { $eq: ['$paymentStatus', 'PAID'] },
                    '$totalAmount',
                    0,
                  ],
                },
              },
            },
          },
        ],
        pending: [
          {
            $match: {
              $or: [
                { paymentStatus: 'PENDING' },
                {
                  'subOrders.status': {
                    $in: ['PLACED', 'CONFIRMED', 'PROCESSING', 'SHIPPED'],
                  },
                },
              ],
            },
          },
          { $count: 'count' },
        ],
        completed: [
          {
            $match: {
              paymentStatus: 'PAID',
              $and: [
                { 'subOrders.status': 'DELIVERED' },
                {
                  'subOrders.status': {
                    $nin: ['PLACED', 'CONFIRMED', 'PROCESSING', 'SHIPPED'],
                  },
                },
              ],
            },
          },
          { $count: 'count' },
        ],
      },
    },
  ]);

  const totalOrders = result?.totals[0]?.totalOrders ?? 0;
  const totalSpent = roundCurrency(result?.totals[0]?.totalSpent ?? 0);
  const pendingOrders = result?.pending[0]?.count ?? 0;
  const completedOrders = result?.completed[0]?.count ?? 0;

  return {
    totalOrders,
    pendingOrders,
    completedOrders,
    totalSpent,
  };
};

export const getSellerAnalytics = async (sellerId: string) => {
  const sellerObjectId = new mongoose.Types.ObjectId(sellerId);
  const sixMonthsAgo = getSixMonthsAgoDate();

  const [productAgg, orderAgg] = await Promise.all([
    Product.aggregate<{
      totalProducts: Array<{ count: number }>;
      lowStockProducts: Array<{
        _id: mongoose.Types.ObjectId;
        name: string;
        stock: number;
        price: number;
      }>;
    }>([
      { $match: { seller: sellerObjectId, isActive: true } },
      {
        $facet: {
          totalProducts: [{ $count: 'count' }],
          lowStockProducts: [
            { $match: { stock: { $lte: 5 } } },
            { $sort: { stock: 1 } },
            { $project: { _id: 1, name: 1, stock: 1, price: 1 } },
          ],
        },
      },
    ]),
    VendorOrder.aggregate<{
      revenueSummary: Array<{ totalRevenue: number }>;
      pendingOrders: Array<{ count: number }>;
      monthlySales: Array<{ month: string; revenue: number; orders: number }>;
      bestSellingProducts: Array<{
        productId: mongoose.Types.ObjectId;
        name: string;
        unitsSold: number;
        revenue: number;
      }>;
    }>([
      { $match: { seller: sellerObjectId } },
      {
        $lookup: {
          from: 'orders',
          localField: 'parentOrder',
          foreignField: '_id',
          as: 'parent',
        },
      },
      { $unwind: '$parent' },
      {
        $facet: {
          revenueSummary: [
            {
              $match: {
                'parent.paymentStatus': 'PAID',
                status: { $nin: ['CANCELLED', 'REFUNDED'] },
              },
            },
            {
              $group: {
                _id: null,
                totalRevenue: { $sum: '$subTotal' },
              },
            },
          ],
          pendingOrders: [
            {
              $match: {
                'parent.paymentStatus': 'PAID',
                status: { $in: ['PLACED', 'CONFIRMED', 'PROCESSING', 'SHIPPED'] },
              },
            },
            { $count: 'count' },
          ],
          monthlySales: [
            {
              $match: {
                'parent.paymentStatus': 'PAID',
                status: { $nin: ['CANCELLED', 'REFUNDED'] },
                createdAt: { $gte: sixMonthsAgo },
              },
            },
            ...buildMonthlyTrendStages('$subTotal'),
          ],
          bestSellingProducts: [
            {
              $match: {
                'parent.paymentStatus': 'PAID',
                status: { $nin: ['CANCELLED', 'REFUNDED'] },
              },
            },
            { $unwind: '$items' },
            {
              $group: {
                _id: '$items.product',
                name: { $first: '$items.name' },
                unitsSold: { $sum: '$items.quantity' },
                revenue: {
                  $sum: { $multiply: ['$items.price', '$items.quantity'] },
                },
              },
            },
            { $sort: { unitsSold: -1, revenue: -1 } },
            { $limit: 5 },
            {
              $project: {
                _id: 0,
                productId: '$_id',
                name: 1,
                unitsSold: 1,
                revenue: { $round: ['$revenue', 2] },
              },
            },
          ],
        },
      },
    ]),
  ]);

  const prodStats = productAgg[0];
  const orderStats = orderAgg[0];

  return {
    totalProducts: prodStats?.totalProducts[0]?.count ?? 0,
    totalRevenue: roundCurrency(
      orderStats?.revenueSummary[0]?.totalRevenue ?? 0
    ),
    pendingOrdersCount: orderStats?.pendingOrders[0]?.count ?? 0,
    monthlySales: orderStats?.monthlySales ?? [],
    bestSellingProducts: orderStats?.bestSellingProducts ?? [],
    lowStockProducts: prodStats?.lowStockProducts ?? [],
  };
};

export const getAdminAnalytics = async () => {
  const sixMonthsAgo = getSixMonthsAgoDate();

  const [userAgg, productAgg, orderAgg, topCategories] = await Promise.all([
    User.aggregate<{
      totalUsers: Array<{ count: number }>;
      sellersByStatus: Array<{ _id: string | null; count: number }>;
    }>([
      {
        $facet: {
          totalUsers: [{ $count: 'count' }],
          sellersByStatus: [
            { $match: { role: 'SELLER' } },
            {
              $group: {
                _id: '$sellerProfile.approvalStatus',
                count: { $sum: 1 },
              },
            },
          ],
        },
      },
    ]),
    Product.aggregate<{ count: number }>([
      { $match: { isActive: true } },
      { $count: 'count' },
    ]),
    Order.aggregate<{
      summary: Array<{ totalOrders: number; totalPlatformRevenue: number }>;
      monthlyRevenueTrend: Array<{
        month: string;
        revenue: number;
        orders: number;
      }>;
    }>([
      {
        $facet: {
          summary: [
            {
              $group: {
                _id: null,
                totalOrders: { $sum: 1 },
                totalPlatformRevenue: {
                  $sum: {
                    $cond: [
                      { $eq: ['$paymentStatus', 'PAID'] },
                      '$totalAmount',
                      0,
                    ],
                  },
                },
              },
            },
          ],
          monthlyRevenueTrend: [
            {
              $match: {
                paymentStatus: 'PAID',
                createdAt: { $gte: sixMonthsAgo },
              },
            },
            ...buildMonthlyTrendStages('$totalAmount'),
          ],
        },
      },
    ]),
    VendorOrder.aggregate<{
      categoryId: mongoose.Types.ObjectId;
      name: string;
      slug: string;
      unitsSold: number;
      revenue: number;
    }>([
      { $match: { status: { $nin: ['CANCELLED', 'REFUNDED'] } } },
      {
        $lookup: {
          from: 'orders',
          localField: 'parentOrder',
          foreignField: '_id',
          as: 'parent',
        },
      },
      { $unwind: '$parent' },
      { $match: { 'parent.paymentStatus': 'PAID' } },
      { $unwind: '$items' },
      {
        $lookup: {
          from: 'products',
          localField: 'items.product',
          foreignField: '_id',
          as: 'productDoc',
        },
      },
      { $unwind: '$productDoc' },
      {
        $lookup: {
          from: 'categories',
          localField: 'productDoc.category',
          foreignField: '_id',
          as: 'categoryDoc',
        },
      },
      { $unwind: '$categoryDoc' },
      {
        $group: {
          _id: '$categoryDoc._id',
          name: { $first: '$categoryDoc.name' },
          slug: { $first: '$categoryDoc.slug' },
          unitsSold: { $sum: '$items.quantity' },
          revenue: {
            $sum: { $multiply: ['$items.price', '$items.quantity'] },
          },
        },
      },
      { $sort: { revenue: -1, unitsSold: -1 } },
      { $limit: 5 },
      {
        $project: {
          _id: 0,
          categoryId: '$_id',
          name: 1,
          slug: 1,
          unitsSold: 1,
          revenue: { $round: ['$revenue', 2] },
        },
      },
    ]),
  ]);

  const sellersMap: Record<string, number> = {};
  for (const entry of userAgg[0]?.sellersByStatus ?? []) {
    if (entry._id) {
      sellersMap[entry._id] = entry.count;
    }
  }

  const activeSellers = sellersMap.APPROVED ?? 0;
  const pendingSellers = sellersMap.PENDING ?? 0;
  const rejectedSellers = sellersMap.REJECTED ?? 0;

  return {
    totalUsers: userAgg[0]?.totalUsers[0]?.count ?? 0,
    totalSellers: {
      total: activeSellers + pendingSellers + rejectedSellers,
      active: activeSellers,
      pending: pendingSellers,
      rejected: rejectedSellers,
    },
    totalProducts: productAgg[0]?.count ?? 0,
    totalOrders: orderAgg[0]?.summary[0]?.totalOrders ?? 0,
    totalPlatformRevenue: roundCurrency(
      orderAgg[0]?.summary[0]?.totalPlatformRevenue ?? 0
    ),
    monthlyRevenueTrend: orderAgg[0]?.monthlyRevenueTrend ?? [],
    topCategories,
  };
};
