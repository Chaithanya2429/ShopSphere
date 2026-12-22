import axios, { type AxiosAdapter, type AxiosResponse } from 'axios'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  withCredentials: true,
})

export const demoMode = import.meta.env.VITE_DEMO_MODE === 'true'

type DemoCategory = { _id: string; name: string; slug: string; description: string; isActive: boolean }
type DemoProduct = {
  _id: string
  name: string
  slug: string
  description: string
  price: number
  stock: number
  images: Array<{ url: string; publicId: string }>
  ratingsAverage: number
  ratingsCount: number
  isActive: boolean
  category: string
  seller: { _id: string; name: string }
  createdAt: string
}

const demoCategories: DemoCategory[] = [
  { _id: 'cat-electronics', name: 'Electronics', slug: 'electronics', description: 'Phones, computers and gadgets', isActive: true },
  { _id: 'cat-fashion', name: 'Fashion', slug: 'fashion', description: 'Clothing and accessories', isActive: true },
  { _id: 'cat-home', name: 'Home & Living', slug: 'home-living', description: 'Furniture and decor', isActive: true },
  { _id: 'cat-beauty', name: 'Beauty', slug: 'beauty', description: 'Skincare and self-care', isActive: true },
]

const demoProducts: DemoProduct[] = [
  { _id: 'prod-headphones', name: 'Aura Wireless Headphones', slug: 'aura-wireless-headphones', description: 'Immersive over-ear sound with active noise cancellation, 40-hour battery life and a comfortable lightweight design.', price: 4999, stock: 18, images: [{ url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=900', publicId: 'demo-1' }], ratingsAverage: 4.8, ratingsCount: 124, isActive: true, category: 'cat-electronics', seller: { _id: 'seller-1', name: 'Aura Store' }, createdAt: '2026-12-20T10:00:00Z' },
  { _id: 'prod-watch', name: 'Pulse Smart Watch', slug: 'pulse-smart-watch', description: 'A refined fitness watch with heart-rate tracking, sleep insights, GPS and a vibrant always-on display.', price: 7999, stock: 9, images: [{ url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=900', publicId: 'demo-2' }], ratingsAverage: 4.6, ratingsCount: 89, isActive: true, category: 'cat-electronics', seller: { _id: 'seller-1', name: 'Aura Store' }, createdAt: '2026-12-18T10:00:00Z' },
  { _id: 'prod-sneakers', name: 'Streetline Sneakers', slug: 'streetline-sneakers', description: 'Everyday sneakers with breathable woven panels, cushioned soles and a clean modern silhouette.', price: 3299, stock: 24, images: [{ url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900', publicId: 'demo-3' }], ratingsAverage: 4.7, ratingsCount: 63, isActive: true, category: 'cat-fashion', seller: { _id: 'seller-2', name: 'Urban Thread' }, createdAt: '2026-12-17T10:00:00Z' },
  { _id: 'prod-bag', name: 'Canvas Weekender', slug: 'canvas-weekender', description: 'A spacious travel bag built with durable canvas, leather accents and organized interior pockets.', price: 2899, stock: 12, images: [{ url: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=900', publicId: 'demo-4' }], ratingsAverage: 4.5, ratingsCount: 47, isActive: true, category: 'cat-fashion', seller: { _id: 'seller-2', name: 'Urban Thread' }, createdAt: '2026-12-15T10:00:00Z' },
  { _id: 'prod-lamp', name: 'Nordic Table Lamp', slug: 'nordic-table-lamp', description: 'Minimal warm-light table lamp for desks and bedside tables, featuring a matte finish and compact footprint.', price: 2499, stock: 16, images: [{ url: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=900', publicId: 'demo-5' }], ratingsAverage: 4.9, ratingsCount: 38, isActive: true, category: 'cat-home', seller: { _id: 'seller-3', name: 'Home Foundry' }, createdAt: '2026-12-14T10:00:00Z' },
  { _id: 'prod-chair', name: 'Comfort Lounge Chair', slug: 'comfort-lounge-chair', description: 'A supportive accent chair with soft upholstery and sculpted wooden legs for relaxed living spaces.', price: 12499, stock: 5, images: [{ url: 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=900', publicId: 'demo-6' }], ratingsAverage: 4.4, ratingsCount: 31, isActive: true, category: 'cat-home', seller: { _id: 'seller-3', name: 'Home Foundry' }, createdAt: '2026-12-12T10:00:00Z' },
  { _id: 'prod-skincare', name: 'Daily Glow Kit', slug: 'daily-glow-kit', description: 'A gentle three-step skincare routine designed to cleanse, hydrate and brighten daily.', price: 1899, stock: 30, images: [{ url: 'https://images.unsplash.com/photo-1556228578-8c89e6adf883?w=900', publicId: 'demo-7' }], ratingsAverage: 4.7, ratingsCount: 72, isActive: true, category: 'cat-beauty', seller: { _id: 'seller-4', name: 'Glow Atelier' }, createdAt: '2026-12-10T10:00:00Z' },
  { _id: 'prod-perfume', name: 'Cedar Oud Eau de Parfum', slug: 'cedar-oud-eau-de-parfum', description: 'A warm woody fragrance with cedar, amber and a subtle oud finish for evening wear.', price: 3599, stock: 14, images: [{ url: 'https://images.unsplash.com/photo-1541643600914-78b084683601?w=900', publicId: 'demo-8' }], ratingsAverage: 4.6, ratingsCount: 55, isActive: true, category: 'cat-beauty', seller: { _id: 'seller-4', name: 'Glow Atelier' }, createdAt: '2026-12-08T10:00:00Z' },
  { _id: 'prod-speaker', name: 'Mini Bluetooth Speaker', slug: 'mini-bluetooth-speaker', description: 'Compact portable speaker with rich stereo sound, splash resistance and up to 12 hours of playback.', price: 2199, stock: 22, images: [{ url: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=900', publicId: 'demo-9' }], ratingsAverage: 4.5, ratingsCount: 46, isActive: true, category: 'cat-electronics', seller: { _id: 'seller-1', name: 'Aura Store' }, createdAt: '2026-12-07T10:00:00Z' },
  { _id: 'prod-camera', name: 'Instant Print Camera', slug: 'instant-print-camera', description: 'A playful instant camera with automatic exposure, close-up lens and credit-card sized prints.', price: 6499, stock: 7, images: [{ url: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=900', publicId: 'demo-10' }], ratingsAverage: 4.7, ratingsCount: 29, isActive: true, category: 'cat-electronics', seller: { _id: 'seller-1', name: 'Aura Store' }, createdAt: '2026-12-06T10:00:00Z' },
  { _id: 'prod-jacket', name: 'Everyday Denim Jacket', slug: 'everyday-denim-jacket', description: 'A versatile mid-weight denim jacket with a relaxed fit, sturdy stitching and classic button front.', price: 2799, stock: 19, images: [{ url: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=900', publicId: 'demo-11' }], ratingsAverage: 4.6, ratingsCount: 34, isActive: true, category: 'cat-fashion', seller: { _id: 'seller-2', name: 'Urban Thread' }, createdAt: '2026-12-05T10:00:00Z' },
  { _id: 'prod-sunglasses', name: 'Solstice Sunglasses', slug: 'solstice-sunglasses', description: 'Lightweight everyday sunglasses with UV400 protection and a durable matte frame.', price: 1599, stock: 26, images: [{ url: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=900', publicId: 'demo-12' }], ratingsAverage: 4.3, ratingsCount: 21, isActive: true, category: 'cat-fashion', seller: { _id: 'seller-2', name: 'Urban Thread' }, createdAt: '2026-12-04T10:00:00Z' },
  { _id: 'prod-planter', name: 'Ceramic Planter Set', slug: 'ceramic-planter-set', description: 'A set of two modern ceramic planters with drainage trays, perfect for herbs and small houseplants.', price: 1299, stock: 32, images: [{ url: 'https://images.unsplash.com/photo-1485955900006-10f4d324d411?w=900', publicId: 'demo-13' }], ratingsAverage: 4.8, ratingsCount: 41, isActive: true, category: 'cat-home', seller: { _id: 'seller-3', name: 'Home Foundry' }, createdAt: '2026-12-03T10:00:00Z' },
  { _id: 'prod-throw', name: 'Soft Knit Throw Blanket', slug: 'soft-knit-throw-blanket', description: 'A cozy textured knit throw made for cool evenings, reading corners and relaxed weekends.', price: 1999, stock: 11, images: [{ url: 'https://images.unsplash.com/photo-1600369671236-e74521d4b6ad?w=900', publicId: 'demo-14' }], ratingsAverage: 4.6, ratingsCount: 18, isActive: true, category: 'cat-home', seller: { _id: 'seller-3', name: 'Home Foundry' }, createdAt: '2026-12-02T10:00:00Z' },
  { _id: 'prod-candle', name: 'Amber & Fig Candle', slug: 'amber-fig-candle', description: 'A hand-poured soy wax candle with warm amber and fresh fig notes, housed in reusable glass.', price: 899, stock: 40, images: [{ url: 'https://images.unsplash.com/photo-1603006905003-be475563bc59?w=900', publicId: 'demo-15' }], ratingsAverage: 4.9, ratingsCount: 67, isActive: true, category: 'cat-home', seller: { _id: 'seller-3', name: 'Home Foundry' }, createdAt: '2026-12-01T10:00:00Z' },
  { _id: 'prod-moisturizer', name: 'Hydrating Face Moisturizer', slug: 'hydrating-face-moisturizer', description: 'A lightweight daily moisturizer with ceramides and hyaluronic acid for lasting hydration.', price: 1099, stock: 28, images: [{ url: 'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=900', publicId: 'demo-16' }], ratingsAverage: 4.7, ratingsCount: 53, isActive: true, category: 'cat-beauty', seller: { _id: 'seller-4', name: 'Glow Atelier' }, createdAt: '2026-11-30T10:00:00Z' },
  { _id: 'prod-sunscreen', name: 'Daily Mineral Sunscreen SPF 50', slug: 'daily-mineral-sunscreen-spf-50', description: 'A comfortable broad-spectrum mineral sunscreen with a sheer finish for everyday wear.', price: 799, stock: 35, images: [{ url: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=900', publicId: 'demo-17' }], ratingsAverage: 4.5, ratingsCount: 39, isActive: true, category: 'cat-beauty', seller: { _id: 'seller-4', name: 'Glow Atelier' }, createdAt: '2026-11-29T10:00:00Z' },
  { _id: 'prod-keyboard', name: 'Mechanical Desk Keyboard', slug: 'mechanical-desk-keyboard', description: 'A compact mechanical keyboard with tactile switches, adjustable lighting and a sturdy aluminum top plate.', price: 4299, stock: 15, images: [{ url: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=900', publicId: 'demo-18' }], ratingsAverage: 4.7, ratingsCount: 44, isActive: true, category: 'cat-electronics', seller: { _id: 'seller-1', name: 'Aura Store' }, createdAt: '2026-11-28T10:00:00Z' },
  { _id: 'prod-mouse', name: 'Ergo Wireless Mouse', slug: 'ergo-wireless-mouse', description: 'A quiet ergonomic wireless mouse with precise tracking and a comfortable contoured shape.', price: 1499, stock: 27, images: [{ url: 'https://images.unsplash.com/photo-1527814050087-3793815479db?w=900', publicId: 'demo-19' }], ratingsAverage: 4.5, ratingsCount: 37, isActive: true, category: 'cat-electronics', seller: { _id: 'seller-1', name: 'Aura Store' }, createdAt: '2026-11-27T10:00:00Z' },
  { _id: 'prod-powerbank', name: 'Fast Charge Power Bank', slug: 'fast-charge-power-bank', description: 'A slim 20,000 mAh power bank with fast USB-C charging and dual-device output.', price: 2299, stock: 21, images: [{ url: 'https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?w=900', publicId: 'demo-20' }], ratingsAverage: 4.6, ratingsCount: 33, isActive: true, category: 'cat-electronics', seller: { _id: 'seller-1', name: 'Aura Store' }, createdAt: '2026-11-26T10:00:00Z' },
  { _id: 'prod-earbuds', name: 'True Wireless Earbuds', slug: 'true-wireless-earbuds', description: 'Pocket-sized wireless earbuds with clear calls, touch controls and a compact charging case.', price: 3199, stock: 13, images: [{ url: 'https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?w=900', publicId: 'demo-21' }], ratingsAverage: 4.4, ratingsCount: 28, isActive: true, category: 'cat-electronics', seller: { _id: 'seller-1', name: 'Aura Store' }, createdAt: '2026-11-25T10:00:00Z' },
  { _id: 'prod-monitor', name: '24-inch Full HD Monitor', slug: '24-inch-full-hd-monitor', description: 'A crisp Full HD display with slim bezels, eye-comfort mode and flexible connectivity for home or office.', price: 10999, stock: 8, images: [{ url: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=900', publicId: 'demo-22' }], ratingsAverage: 4.6, ratingsCount: 19, isActive: true, category: 'cat-electronics', seller: { _id: 'seller-1', name: 'Aura Store' }, createdAt: '2026-11-24T10:00:00Z' },
  { _id: 'prod-webcam', name: 'HD Streaming Webcam', slug: 'hd-streaming-webcam', description: 'A plug-and-play HD webcam with automatic light correction and a built-in privacy cover.', price: 2599, stock: 17, images: [{ url: 'https://images.unsplash.com/photo-1587826080692-f439cd0b70da?w=900', publicId: 'demo-23' }], ratingsAverage: 4.3, ratingsCount: 16, isActive: true, category: 'cat-electronics', seller: { _id: 'seller-1', name: 'Aura Store' }, createdAt: '2026-11-23T10:00:00Z' },
  { _id: 'prod-hoodie', name: 'Classic Everyday Hoodie', slug: 'classic-everyday-hoodie', description: 'A soft cotton-blend hoodie with a relaxed fit, brushed interior and durable ribbed cuffs.', price: 1899, stock: 23, images: [{ url: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=900', publicId: 'demo-24' }], ratingsAverage: 4.7, ratingsCount: 31, isActive: true, category: 'cat-fashion', seller: { _id: 'seller-2', name: 'Urban Thread' }, createdAt: '2026-11-22T10:00:00Z' },
  { _id: 'prod-tshirt', name: 'Essential Cotton T-Shirt', slug: 'essential-cotton-t-shirt', description: 'An easy everyday crew-neck tee cut from breathable cotton with a clean, versatile fit.', price: 799, stock: 45, images: [{ url: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900', publicId: 'demo-25' }], ratingsAverage: 4.5, ratingsCount: 52, isActive: true, category: 'cat-fashion', seller: { _id: 'seller-2', name: 'Urban Thread' }, createdAt: '2026-11-21T10:00:00Z' },
  { _id: 'prod-wallet', name: 'Leather Everyday Wallet', slug: 'leather-everyday-wallet', description: 'A slim genuine-leather wallet with multiple card slots and a convenient cash compartment.', price: 1399, stock: 20, images: [{ url: 'https://images.unsplash.com/photo-1627123424574-724758594e93?w=900', publicId: 'demo-26' }], ratingsAverage: 4.6, ratingsCount: 25, isActive: true, category: 'cat-fashion', seller: { _id: 'seller-2', name: 'Urban Thread' }, createdAt: '2026-11-20T10:00:00Z' },
  { _id: 'prod-cap', name: 'Washed Cotton Baseball Cap', slug: 'washed-cotton-baseball-cap', description: 'A soft washed-cotton cap with an adjustable strap and a timeless everyday profile.', price: 699, stock: 31, images: [{ url: 'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?w=900', publicId: 'demo-27' }], ratingsAverage: 4.4, ratingsCount: 18, isActive: true, category: 'cat-fashion', seller: { _id: 'seller-2', name: 'Urban Thread' }, createdAt: '2026-11-19T10:00:00Z' },
  { _id: 'prod-scarf', name: 'Soft Woven Winter Scarf', slug: 'soft-woven-winter-scarf', description: 'A warm, lightweight woven scarf with a soft touch and fringed ends for cooler days.', price: 999, stock: 16, images: [{ url: 'https://images.unsplash.com/photo-1601924994987-69e26d50dc26?w=900', publicId: 'demo-28' }], ratingsAverage: 4.5, ratingsCount: 14, isActive: true, category: 'cat-fashion', seller: { _id: 'seller-2', name: 'Urban Thread' }, createdAt: '2026-11-18T10:00:00Z' },
  { _id: 'prod-belt', name: 'Reversible Classic Belt', slug: 'reversible-classic-belt', description: 'A polished reversible belt with a simple buckle, made to pair easily with work and weekend outfits.', price: 1199, stock: 18, images: [{ url: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=900', publicId: 'demo-29' }], ratingsAverage: 4.3, ratingsCount: 12, isActive: true, category: 'cat-fashion', seller: { _id: 'seller-2', name: 'Urban Thread' }, createdAt: '2026-11-17T10:00:00Z' },
  { _id: 'prod-vase', name: 'Sculpted Ceramic Vase', slug: 'sculpted-ceramic-vase', description: 'A handcrafted-look ceramic vase with a softly sculpted silhouette for shelves and tables.', price: 1499, stock: 14, images: [{ url: 'https://images.unsplash.com/photo-1578500494198-246f612d3b3d?w=900', publicId: 'demo-30' }], ratingsAverage: 4.7, ratingsCount: 22, isActive: true, category: 'cat-home', seller: { _id: 'seller-3', name: 'Home Foundry' }, createdAt: '2026-11-16T10:00:00Z' },
  { _id: 'prod-bedding', name: 'Cotton Bed Sheet Set', slug: 'cotton-bed-sheet-set', description: 'A breathable cotton sheet set with a smooth finish, including one fitted sheet and two pillowcases.', price: 2999, stock: 10, images: [{ url: 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=900', publicId: 'demo-31' }], ratingsAverage: 4.6, ratingsCount: 26, isActive: true, category: 'cat-home', seller: { _id: 'seller-3', name: 'Home Foundry' }, createdAt: '2026-11-15T10:00:00Z' },
  { _id: 'prod-coffee-table', name: 'Round Oak Side Table', slug: 'round-oak-side-table', description: 'A compact oak-finish side table with a sturdy three-leg design for living rooms or bedside use.', price: 4499, stock: 6, images: [{ url: 'https://images.unsplash.com/photo-1499933374294-4584851497cc?w=900', publicId: 'demo-32' }], ratingsAverage: 4.5, ratingsCount: 11, isActive: true, category: 'cat-home', seller: { _id: 'seller-3', name: 'Home Foundry' }, createdAt: '2026-11-14T10:00:00Z' },
  { _id: 'prod-mug-set', name: 'Stoneware Coffee Mug Set', slug: 'stoneware-coffee-mug-set', description: 'A set of four durable stoneware mugs with a glazed finish, sized for coffee, tea and cocoa.', price: 1199, stock: 25, images: [{ url: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=900', publicId: 'demo-33' }], ratingsAverage: 4.8, ratingsCount: 35, isActive: true, category: 'cat-home', seller: { _id: 'seller-3', name: 'Home Foundry' }, createdAt: '2026-11-13T10:00:00Z' },
  { _id: 'prod-desk-organizer', name: 'Wooden Desk Organizer', slug: 'wooden-desk-organizer', description: 'A compact desktop organizer with sections for stationery, accessories and everyday essentials.', price: 999, stock: 29, images: [{ url: 'https://images.unsplash.com/photo-1497215728101-856f4ea42174?w=900', publicId: 'demo-34' }], ratingsAverage: 4.4, ratingsCount: 17, isActive: true, category: 'cat-home', seller: { _id: 'seller-3', name: 'Home Foundry' }, createdAt: '2026-11-12T10:00:00Z' },
  { _id: 'prod-cleanser', name: 'Gentle Daily Face Cleanser', slug: 'gentle-daily-face-cleanser', description: 'A gentle, fragrance-free cleanser that removes daily buildup without stripping skin of moisture.', price: 649, stock: 33, images: [{ url: 'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=900', publicId: 'demo-35' }], ratingsAverage: 4.6, ratingsCount: 48, isActive: true, category: 'cat-beauty', seller: { _id: 'seller-4', name: 'Glow Atelier' }, createdAt: '2026-11-11T10:00:00Z' },
  { _id: 'prod-lip-balm', name: 'Nourishing Lip Balm Duo', slug: 'nourishing-lip-balm-duo', description: 'A two-piece lip balm set with a smooth, nourishing formula for comfortable everyday wear.', price: 399, stock: 42, images: [{ url: 'https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=900', publicId: 'demo-36' }], ratingsAverage: 4.5, ratingsCount: 32, isActive: true, category: 'cat-beauty', seller: { _id: 'seller-4', name: 'Glow Atelier' }, createdAt: '2026-11-10T10:00:00Z' },
  { _id: 'prod-hair-oil', name: 'Botanical Hair Oil', slug: 'botanical-hair-oil', description: 'A lightweight botanical hair oil blend to smooth dry ends and add a soft, healthy-looking shine.', price: 899, stock: 19, images: [{ url: 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?w=900', publicId: 'demo-37' }], ratingsAverage: 4.4, ratingsCount: 20, isActive: true, category: 'cat-beauty', seller: { _id: 'seller-4', name: 'Glow Atelier' }, createdAt: '2026-11-09T10:00:00Z' },
  { _id: 'prod-face-mask', name: 'Overnight Hydration Mask', slug: 'overnight-hydration-mask', description: 'A soothing overnight mask that helps leave skin feeling soft and replenished by morning.', price: 1299, stock: 15, images: [{ url: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=900', publicId: 'demo-38' }], ratingsAverage: 4.7, ratingsCount: 24, isActive: true, category: 'cat-beauty', seller: { _id: 'seller-4', name: 'Glow Atelier' }, createdAt: '2026-11-08T10:00:00Z' },
  { _id: 'prod-makeup-brushes', name: 'Soft Touch Makeup Brush Set', slug: 'soft-touch-makeup-brush-set', description: 'A practical five-piece brush set with soft bristles for smooth and even makeup application.', price: 999, stock: 27, images: [{ url: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=900', publicId: 'demo-39' }], ratingsAverage: 4.6, ratingsCount: 29, isActive: true, category: 'cat-beauty', seller: { _id: 'seller-4', name: 'Glow Atelier' }, createdAt: '2026-11-07T10:00:00Z' },
]

const readDemo = <T>(key: string, fallback: T): T => {
  try {
    const value = localStorage.getItem(`shopsphere-demo:${key}`)
    return value ? JSON.parse(value) as T : fallback
  } catch {
    return fallback
  }
}

const writeDemo = (key: string, value: unknown) => {
  try {
    localStorage.setItem(`shopsphere-demo:${key}`, JSON.stringify(value))
  } catch {
    // The demo remains usable even if storage is unavailable.
  }
}

const demoWishlist = new Set<string>(readDemo<string[]>('wishlist', []))
const demoCart = new Map<string, number>(Object.entries(readDemo<Record<string, number>>('cart', {})))

const customerUser = {
  id: 'demo-customer',
  name: 'Demo Customer',
  email: 'demo@shopsphere.local',
  role: 'CUSTOMER',
  isActive: true,
  sellerProfile: undefined,
}

const sellerUser = {
  id: 'demo-seller',
  name: 'Demo Seller',
  email: 'seller@shopsphere.local',
  role: 'SELLER',
  isActive: true,
  sellerProfile: {
    storeName: 'Aura Store',
    storeDescription: 'Quality electronics and everyday essentials.',
    gstNumber: 'DEMO-GST-100',
    approvalStatus: 'APPROVED',
  },
}

const adminUser = {
  id: 'demo-admin',
  name: 'Demo Admin',
  email: 'admin@shopsphere.local',
  role: 'ADMIN',
  isActive: true,
  sellerProfile: undefined,
}

let demoSession = readDemo<typeof customerUser | typeof sellerUser | typeof adminUser | null>('session', null)

const demoOrders = readDemo<Array<Record<string, unknown>>>('orders', [])
const demoNotifications = readDemo<Array<Record<string, unknown>>>('notifications', [
  { _id: 'notice-1', title: 'Welcome to ShopSphere', message: 'Discover curated products from trusted independent sellers.', isRead: false, link: '/catalog', createdAt: '2026-12-22T10:00:00Z' },
])
const demoComplaints = readDemo<Array<Record<string, unknown>>>('complaints', [])

let accessToken: string | null = null
let refreshPromise: Promise<string | null> | null = null

function demoResponse(config: { url?: string; method?: string; params?: Record<string, unknown>; data?: unknown }) {
  const url = config.url || ''
  const method = (config.method || 'get').toLowerCase()
  const body = typeof config.data === 'string' ? JSON.parse(config.data || '{}') : (config.data as Record<string, unknown> | undefined) || {}
  const success = (data: unknown) => ({ success: true, message: 'Demo response', data })

  if (url.includes('/auth/me')) return success({ user: demoSession })
  if (url.includes('/auth/login')) {
    const email = String(body.email || '').toLowerCase()
    demoSession = email.includes('admin') ? adminUser : email.includes('seller') ? sellerUser : customerUser
    if (!demoSession.email && body.email) {
      demoSession = { ...customerUser, email: String(body.email), name: String(body.email).split('@')[0] }
    }
    writeDemo('session', demoSession)
    accessToken = 'demo-access-token'
    return success({ user: demoSession, accessToken })
  }
  if (url.includes('/auth/register-seller')) {
    demoSession = {
      ...sellerUser,
      name: String(body.name || 'Demo Seller'),
      email: String(body.email || 'seller@shopsphere.local'),
      sellerProfile: {
        ...sellerUser.sellerProfile,
        storeName: String(body.storeName || 'My Store'),
        storeDescription: String(body.storeDescription || 'A new seller store'),
        gstNumber: String(body.gstNumber || ''),
        approvalStatus: 'PENDING',
      },
    }
    writeDemo('session', demoSession)
    return success({ user: demoSession })
  }
  if (url.includes('/auth/register')) {
    demoSession = {
      ...customerUser,
      name: String(body.name || 'Demo Customer'),
      email: String(body.email || 'demo@shopsphere.local'),
    }
    writeDemo('session', demoSession)
    return success({ user: demoSession })
  }
  if (url.includes('/auth/logout')) {
    demoSession = null
    accessToken = null
    writeDemo('session', null)
    return success({ loggedOut: true })
  }

  if (url === '/categories') return success({ categories: demoCategories })

  if (url.startsWith('/products/')) {
    const id = url.split('/products/')[1]
    const product = demoProducts.find((item) => item._id === id)
    if (method === 'patch' || method === 'post') {
      return success({ product: product || demoProducts[0] })
    }
    if (method === 'delete') return success({ deleted: true })
    return success({ product: product || demoProducts[0] })
  }

  if (url === '/products') {
    const params = config.params || {}
    let products = [...demoProducts]
    if (typeof params.category === 'string' && params.category) products = products.filter((item) => item.category === params.category)
    if (typeof params.search === 'string' && params.search) {
      const search = params.search.toLowerCase()
      products = products.filter((item) => `${item.name} ${item.description}`.toLowerCase().includes(search))
    }
    if (params.sort === 'price_asc') products.sort((a, b) => a.price - b.price)
    if (params.sort === 'price_desc') products.sort((a, b) => b.price - a.price)
    if (params.sort === 'rating') products.sort((a, b) => b.ratingsAverage - a.ratingsAverage)
    if (params.inStock === 'true') products = products.filter((item) => item.stock > 0)
    if (params.inStock === 'false') products = products.filter((item) => item.stock === 0)
    return success({ products, pagination: { total: products.length, page: 1, pages: 1, limit: Number(params.limit || 12) } })
  }

  if (url === '/cart' && method === 'delete') {
    demoCart.clear()
    writeDemo('cart', {})
    return success({ cleared: true })
  }
  if (url === '/cart') {
    const items = demoProducts.filter((product) => demoCart.has(product._id)).map((product) => ({
      product: { id: product._id, name: product.name, price: product.price, stock: product.stock, images: product.images, isActive: true },
      seller: { id: product.seller._id, name: product.seller.name, storeName: product.seller.name },
      quantity: demoCart.get(product._id) || 1,
      lineTotal: product.price * (demoCart.get(product._id) || 1),
    }))
    return success({
      cart: { id: 'demo-cart', user: demoSession?.id || 'guest', items, sellerGroups: [], subtotal: items.reduce((sum, item) => sum + item.lineTotal, 0), totalItems: items.reduce((sum, item) => sum + item.quantity, 0) },
      warnings: [],
    })
  }
  if (url.startsWith('/cart/items')) {
    const id = url.split('/cart/items/')[1]
    if (method === 'delete' && id) demoCart.delete(id)
    if (method === 'patch' && id) {
      const product = demoProducts.find((item) => item._id === id)
      const quantity = Math.floor(Number(body.quantity))
      if (product && Number.isFinite(quantity) && quantity > 0) {
        demoCart.set(id, Math.min(quantity, product.stock))
      }
    }
    if (method === 'post') {
      const productId = String(body.productId || '')
      const product = demoProducts.find((item) => item._id === productId)
      const requestedQuantity = Math.floor(Number(body.quantity || 1))
      if (product && Number.isFinite(requestedQuantity) && requestedQuantity > 0) {
        const quantity = Math.min(requestedQuantity, product.stock)
        demoCart.set(productId, Math.min((demoCart.get(productId) || 0) + quantity, product.stock))
      }
    }
    writeDemo('cart', Object.fromEntries(demoCart))
    return success({ updated: true })
  }

  if (url === '/wishlist') return success({ wishlist: { products: demoProducts.filter((product) => demoWishlist.has(product._id)) } })
  if (url.startsWith('/wishlist/')) {
    const id = url.replace('/wishlist/', '').split('/')[0]
    if (method === 'delete') demoWishlist.delete(id)
    if (method === 'post' && url.endsWith('/move-to-cart')) {
      demoCart.set(id, 1)
      demoWishlist.delete(id)
      writeDemo('cart', Object.fromEntries(demoCart))
    } else if (method === 'post') {
      demoWishlist.add(id)
    }
    writeDemo('wishlist', [...demoWishlist])
    return success({ updated: true })
  }

  if (url.includes('/reviews/product/')) {
    const productId = url.split('/reviews/product/')[1]?.split('?')[0]
    const reviewKey = `reviews:${productId}`
    const reviews = readDemo<Array<{ _id: string; rating: number; comment: string; customer?: { name: string } }>>(reviewKey, [
      { _id: 'review-1', rating: 5, comment: 'Excellent quality and fast delivery.', customer: { name: 'Aarav' } },
      { _id: 'review-2', rating: 4, comment: 'Works well and matches the description.', customer: { name: 'Meera' } },
    ])
    if (method === 'post') {
      reviews.unshift({
        _id: `review-${Date.now()}`,
        rating: Number(body.rating || 5),
        comment: String(body.comment || ''),
        customer: { name: demoSession?.name || 'Customer' },
      })
      writeDemo(reviewKey, reviews)
    }
    return success({ reviews, pagination: { total: reviews.length, page: 1, pages: 1, limit: 20 } })
  }

  if (url.includes('/orders/checkout')) {
    const items = demoProducts.filter((product) => demoCart.has(product._id)).map((product) => ({
      product: product._id,
      name: product.name,
      price: product.price,
      quantity: demoCart.get(product._id) || 1,
    }))
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
    const orderNumber = `SS-DEMO-${String(1001 + demoOrders.length)}`
    const orderId = `demo-order-${Date.now()}`
    const subOrders = [{
      _id: `demo-sub-${Date.now()}`,
      subOrderNumber: `${orderNumber}-1`,
      status: 'PLACED',
      subTotal: subtotal,
      trackingNumber: '',
      items,
      statusHistory: [{ status: 'PLACED', updatedAt: new Date().toISOString() }],
    }]
    demoOrders.unshift({
      _id: orderId,
      orderNumber,
      createdAt: new Date().toISOString(),
      totalAmount: subtotal,
      paymentStatus: 'PENDING',
      shippingAddress: body.shippingAddress,
      subOrders,
    })
    return success({
      order: { orderNumber, _id: orderId },
      razorpayOrder: { keyId: 'demo', amount: subtotal * 100, currency: 'INR', id: `order_${orderId}` },
    })
  }
  if (url.includes('/payments/verify')) {
    const order = demoOrders[0]
    if (order) {
      order.paymentStatus = 'PAID'
      writeDemo('orders', demoOrders)
      demoCart.clear()
      writeDemo('cart', {})
      demoNotifications.unshift({
        _id: `notice-${Date.now()}`,
        title: 'Payment successful',
        message: `Order ${String(order.orderNumber)} has been confirmed.`,
        isRead: false,
        link: `/orders/${String(order._id)}`,
        createdAt: new Date().toISOString(),
      })
      writeDemo('notifications', demoNotifications)
    }
    return success({ verified: true })
  }
  if (url.includes('/orders/my-orders')) return success({ count: demoOrders.length, orders: demoOrders })
  if (url.includes('/orders/seller/manage')) {
    const subOrders = demoOrders.flatMap((order) => (order.subOrders as Array<Record<string, unknown>> || []).map((sub) => ({ ...sub, orderNumber: order.orderNumber })))
    return success({ subOrders, pagination: { total: subOrders.length, page: 1, pages: 1, limit: 20 } })
  }
  if (url.includes('/orders/admin/all')) return success({ orders: demoOrders, pagination: { total: demoOrders.length, page: 1, pages: 1, limit: 20 } })
  if (url.startsWith('/orders/') && method === 'get') {
    const id = url.split('/orders/')[1]
    const order = demoOrders.find((item) => item._id === id)
    if (order) return success({ order, subOrders: order.subOrders, invoice: { orderNumber: order.orderNumber } })
  }
  if (url.includes('/orders/sub-orders/') && url.endsWith('/cancel')) {
    const id = url.split('/orders/sub-orders/')[1].split('/')[0]
    for (const order of demoOrders) {
      const subOrders = order.subOrders as Array<Record<string, unknown>> || []
      const sub = subOrders.find((item) => item._id === id)
      if (sub) {
        sub.status = 'CANCELLED'
        sub.statusHistory = [...(sub.statusHistory as Array<Record<string, unknown>> || []), { status: 'CANCELLED', updatedAt: new Date().toISOString() }]
      }
    }
    writeDemo('orders', demoOrders)
    return success({ cancelled: true })
  }
  if (url.includes('/orders/seller/sub-orders/') && method === 'patch') {
    const id = url.split('/orders/seller/sub-orders/')[1].split('/')[0]
    for (const order of demoOrders) {
      const subOrders = order.subOrders as Array<Record<string, unknown>> || []
      const sub = subOrders.find((item) => item._id === id)
      if (sub) {
        sub.status = body.status
        if (body.trackingNumber) sub.trackingNumber = body.trackingNumber
        sub.statusHistory = [...(sub.statusHistory as Array<Record<string, unknown>> || []), { status: body.status, updatedAt: new Date().toISOString() }]
      }
    }
    writeDemo('orders', demoOrders)
    return success({ updated: true })
  }

  if (url.includes('/notifications/read-all')) {
    demoNotifications.forEach((item) => { item.isRead = true })
    writeDemo('notifications', demoNotifications)
  }
  if (url.includes('/notifications')) return success({ notifications: demoNotifications, unreadCount: demoNotifications.filter((item) => !item.isRead).length })
  if (url.includes('/complaints/my')) return success({ complaints: demoComplaints })
  if (url.includes('/complaints') && method === 'post') {
    const complaint = { _id: `complaint-${Date.now()}`, subject: body.subject, description: body.description, status: 'OPEN', createdAt: new Date().toISOString(), adminResponse: '' }
    demoComplaints.unshift(complaint)
    writeDemo('complaints', demoComplaints)
    return success({ complaint })
  }
  if (url.includes('/complaints')) return success({ complaints: demoComplaints })

  if (url.includes('/analytics/seller')) return success({
    totalProducts: demoProducts.length,
    totalRevenue: 48450,
    pendingOrdersCount: 3,
    monthlySales: [{ month: 'Oct', revenue: 12000, orders: 8 }, { month: 'Nov', revenue: 18000, orders: 12 }, { month: 'Dec', revenue: 18450, orders: 14 }],
    bestSellingProducts: [{ name: 'Headphones', unitsSold: 18, revenue: 89982 }, { name: 'Sneakers', unitsSold: 14, revenue: 46186 }],
    lowStockProducts: [{ name: 'Comfort Lounge Chair', stock: 5 }],
  })
  if (url.includes('/analytics/admin')) return success({
    totalUsers: 128,
    totalSellers: { total: 24, active: 18, pending: 4, rejected: 2 },
    totalProducts: demoProducts.length,
    totalOrders: 86,
    totalPlatformRevenue: 284500,
    monthlyRevenueTrend: [{ month: 'Oct', revenue: 68000, orders: 24 }, { month: 'Nov', revenue: 92000, orders: 31 }, { month: 'Dec', revenue: 124500, orders: 31 }],
    topCategories: [{ name: 'Electronics', unitsSold: 42, revenue: 168000 }, { name: 'Fashion', unitsSold: 35, revenue: 68000 }, { name: 'Home', unitsSold: 21, revenue: 48500 }],
  })
  if (url.includes('/admin/sellers/pending')) return success({ count: 0, sellers: [] })
  if (url.includes('/admin/sellers/') && method === 'patch') {
    return success({ updated: true })
  }
  if (url.includes('/complaints/') && method === 'patch') {
    const id = url.split('/complaints/')[1].split('/')[0]
    const complaint = demoComplaints.find((item) => item._id === id)
    if (complaint) {
      complaint.status = body.status
      if (body.adminResponse) complaint.adminResponse = body.adminResponse
      writeDemo('complaints', demoComplaints)
    }
    return success({ updated: true })
  }

  return success({ updated: true })
}

export const setAccessToken = (token: string | null) => {
  accessToken = token
}

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }
  if (demoMode) {
    const demoAdapter: AxiosAdapter = async (adapterConfig): Promise<AxiosResponse> =>
      ({
        data: demoResponse(adapterConfig),
        status: 200,
        statusText: 'OK',
        headers: new axios.AxiosHeaders(),
        config: adapterConfig,
      })
    config.adapter = demoAdapter
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config
    if (
      error.response?.status !== 401 ||
      original?.url?.includes('/auth/refresh') ||
      original?.url?.includes('/auth/login') ||
      original?._retry
    ) {
      return Promise.reject(error)
    }

    original._retry = true
    if (!refreshPromise) {
      refreshPromise = api
        .post('/auth/refresh')
        .then((response) => {
          const token = response.data?.data?.accessToken as string
          setAccessToken(token)
          return token
        })
        .catch(() => {
          setAccessToken(null)
          return null
        })
        .finally(() => {
          refreshPromise = null
        })
    }

    const token = await refreshPromise
    if (!token) return Promise.reject(error)
    original.headers.Authorization = `Bearer ${token}`
    return api(original)
  },
)

export interface ApiEnvelope<T> {
  success: boolean
  message: string
  data: T
}

