import { Types } from 'mongoose';
import { AppError } from '../../utils/AppError.js';
import { IProductImage, Product } from '../products/product.model.js';
import { Cart } from './cart.model.js';

interface PopulatedSeller {
  _id: Types.ObjectId;
  name: string;
  sellerProfile?: {
    storeName?: string;
  };
}

interface PopulatedProduct {
  _id: Types.ObjectId;
  name: string;
  price: number;
  stock: number;
  images: IProductImage[];
  isActive: boolean;
  seller: PopulatedSeller | Types.ObjectId | null;
}

export interface HydratedCartItem {
  product: {
    id: string;
    name: string;
    price: number;
    stock: number;
    images: IProductImage[];
    isActive: boolean;
  };
  seller: {
    id: string;
    name: string;
    storeName: string;
  };
  quantity: number;
  lineTotal: number;
}

export interface SellerCartGroup {
  sellerId: string;
  storeName: string;
  subtotal: number;
  items: HydratedCartItem[];
}

export interface HydratedCartResponse {
  cart: {
    id: string | null;
    user: string;
    items: HydratedCartItem[];
    sellerGroups: SellerCartGroup[];
    subtotal: number;
    totalItems: number;
  };
  warnings: string[];
}

const roundCurrency = (amount: number): number => Math.round(amount * 100) / 100;

const isPopulatedSeller = (
  seller: PopulatedProduct['seller']
): seller is PopulatedSeller => {
  return (
    seller !== null &&
    typeof seller === 'object' &&
    '_id' in seller &&
    'name' in seller
  );
};

export const getHydratedCart = async (
  userId: string
): Promise<HydratedCartResponse> => {
  const cart = await Cart.findOne({ user: userId }).populate({
    path: 'items.product',
    select: 'name price stock images isActive seller',
    populate: {
      path: 'seller',
      select: 'name sellerProfile.storeName',
    },
  });

  if (!cart) {
    return {
      cart: {
        id: null,
        user: userId,
        items: [],
        sellerGroups: [],
        subtotal: 0,
        totalItems: 0,
      },
      warnings: [],
    };
  }

  const warnings: string[] = [];
  const validRawItems: { product: Types.ObjectId; quantity: number }[] = [];
  const hydratedItems: HydratedCartItem[] = [];
  let modified = false;

  for (const item of cart.items) {
    const product = item.product as unknown as PopulatedProduct | null;

    if (!product) {
      warnings.push(
        'An item in your cart is no longer available and was removed.'
      );
      modified = true;
      continue;
    }

    if (!product.isActive) {
      warnings.push(
        `${product.name} is no longer available and was removed from your cart.`
      );
      modified = true;
      continue;
    }

    if (product.stock <= 0) {
      warnings.push(
        `${product.name} is currently out of stock and was removed from your cart.`
      );
      modified = true;
      continue;
    }

    let quantity = item.quantity;
    if (quantity > product.stock) {
      quantity = product.stock;
      warnings.push(
        `${product.name} quantity was adjusted to ${product.stock} due to limited stock.`
      );
      modified = true;
    }

    validRawItems.push({
      product: product._id,
      quantity,
    });

    const sellerInfo = isPopulatedSeller(product.seller)
      ? {
          id: product.seller._id.toString(),
          name: product.seller.name,
          storeName: product.seller.sellerProfile?.storeName ?? product.seller.name,
        }
      : {
          id: product.seller ? product.seller.toString() : '',
          name: 'Seller',
          storeName: 'Seller Store',
        };

    hydratedItems.push({
      product: {
        id: product._id.toString(),
        name: product.name,
        price: product.price,
        stock: product.stock,
        images: product.images,
        isActive: product.isActive,
      },
      seller: sellerInfo,
      quantity,
      lineTotal: roundCurrency(product.price * quantity),
    });
  }

  if (modified) {
    cart.items = validRawItems;
    await cart.save();
  }

  const groupMap = new Map<string, SellerCartGroup>();
  let subtotal = 0;
  let totalItems = 0;

  for (const hydratedItem of hydratedItems) {
    subtotal += hydratedItem.lineTotal;
    totalItems += hydratedItem.quantity;

    const sellerId = hydratedItem.seller.id;
    const existingGroup = groupMap.get(sellerId);
    if (existingGroup) {
      existingGroup.items.push(hydratedItem);
      existingGroup.subtotal = roundCurrency(
        existingGroup.subtotal + hydratedItem.lineTotal
      );
    } else {
      groupMap.set(sellerId, {
        sellerId,
        storeName: hydratedItem.seller.storeName,
        subtotal: hydratedItem.lineTotal,
        items: [hydratedItem],
      });
    }
  }

  return {
    cart: {
      id: cart._id.toString(),
      user: userId,
      items: hydratedItems,
      sellerGroups: Array.from(groupMap.values()),
      subtotal: roundCurrency(subtotal),
      totalItems,
    },
    warnings,
  };
};

export const addItemToCart = async (
  userId: string,
  productId: string,
  quantity: number
): Promise<HydratedCartResponse> => {
  const product = await Product.findById(productId);
  if (!product || !product.isActive) {
    throw new AppError('Product not found or is currently unavailable.', 404);
  }

  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = new Cart({ user: userId, items: [] });
  }

  const existingItem = cart.items.find(
    (item) => item.product.toString() === productId
  );
  const existingQty = existingItem ? existingItem.quantity : 0;
  const newQty = existingQty + quantity;

  if (product.stock <= 0 || newQty > product.stock) {
    throw new AppError(
      `Insufficient stock for ${product.name}. Available: ${product.stock}, currently in cart: ${existingQty}.`,
      400
    );
  }

  if (existingItem) {
    existingItem.quantity = newQty;
  } else {
    cart.items.push({ product: product._id, quantity });
  }

  await cart.save();
  return getHydratedCart(userId);
};

export const updateCartItemQuantity = async (
  userId: string,
  productId: string,
  quantity: number
): Promise<HydratedCartResponse> => {
  const cart = await Cart.findOne({ user: userId });
  if (!cart) {
    throw new AppError('Cart not found.', 404);
  }

  const itemIndex = cart.items.findIndex(
    (item) => item.product.toString() === productId
  );
  if (itemIndex === -1) {
    throw new AppError('Product not found in cart.', 404);
  }

  if (quantity === 0) {
    cart.items.splice(itemIndex, 1);
    await cart.save();
    return getHydratedCart(userId);
  }

  const product = await Product.findById(productId);
  if (!product || !product.isActive) {
    throw new AppError('Product not found or is currently unavailable.', 404);
  }

  if (quantity > product.stock) {
    throw new AppError(
      `Insufficient stock for ${product.name}. Available stock: ${product.stock}.`,
      400
    );
  }

  cart.items[itemIndex].quantity = quantity;
  await cart.save();

  return getHydratedCart(userId);
};

export const removeCartItem = async (
  userId: string,
  productId: string
): Promise<HydratedCartResponse> => {
  const cart = await Cart.findOne({ user: userId });
  if (!cart) {
    throw new AppError('Cart not found.', 404);
  }

  const initialLength = cart.items.length;
  cart.items = cart.items.filter(
    (item) => item.product.toString() !== productId
  );

  if (cart.items.length === initialLength) {
    throw new AppError('Product not found in cart.', 404);
  }

  await cart.save();
  return getHydratedCart(userId);
};

export const clearCart = async (
  userId: string
): Promise<HydratedCartResponse> => {
  await Cart.findOneAndUpdate(
    { user: userId },
    { $set: { items: [] } },
    { new: true }
  );

  return getHydratedCart(userId);
};
