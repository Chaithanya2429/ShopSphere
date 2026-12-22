export interface Pagination {
  total: number
  page: number
  pages: number
  limit: number
}

export interface Category {
  _id: string
  name: string
  slug: string
  description?: string
  isActive: boolean
}

export interface ProductImage {
  url: string
  publicId: string
}

export interface Product {
  _id: string
  name: string
  slug: string
  description: string
  price: number
  stock: number
  images: ProductImage[]
  ratingsAverage: number
  ratingsCount: number
  isActive: boolean
  category: Category | string
  seller: { _id: string; name: string; sellerProfile?: { storeName?: string } } | string
  createdAt: string
}

export interface CartItem {
  product: { id: string; name: string; price: number; stock: number; images: ProductImage[]; isActive: boolean }
  seller: { id: string; name: string; storeName: string }
  quantity: number
  lineTotal: number
}

export interface Cart {
  id: string | null
  user: string
  items: CartItem[]
  sellerGroups: Array<{ sellerId: string; storeName: string; subtotal: number; items: CartItem[] }>
  subtotal: number
  totalItems: number
}

