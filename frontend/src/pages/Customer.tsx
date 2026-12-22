import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Heart, Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react'
import { api } from '../lib/api'
import type { Cart, Category, Pagination, Product } from '../lib/types'
import { EmptyState, ErrorState, Loading, ProductCard } from '../components/UI'
import { useAuth } from '../store/auth'

export function HomePage() {
  const categories = useQuery({ queryKey: ['categories'], queryFn: async () => (await api.get('/categories')).data.data.categories as Category[] })
  const products = useQuery({ queryKey: ['featured'], queryFn: async () => (await api.get('/products', { params: { limit: 8, sort: 'newest' } })).data.data.products as Product[] })
  return <div className="container-page py-8"><section className="mb-8 rounded-2xl bg-gradient-to-r from-emerald-800 to-emerald-600 px-6 py-10 text-white sm:px-10"><span className="text-sm font-bold uppercase tracking-widest text-emerald-100">Fresh marketplace</span><h1 className="mt-2 text-3xl font-extrabold sm:text-5xl">Everything you need,<br />from trusted sellers</h1><Link to="/catalog" className="mt-6 inline-flex rounded-lg bg-white px-5 py-3 font-bold text-emerald-800">Shop now</Link></section><h2 className="mb-4 text-xl font-extrabold">Shop by category</h2>{categories.isLoading ? <Loading /> : <div className="mb-8 flex gap-3 overflow-x-auto">{categories.data?.map((c) => <Link key={c._id} to={`/catalog?category=${c._id}`} className="card min-w-40 px-5 py-4 text-center font-bold hover:border-emerald-300">{c.name}</Link>)}</div>}<h2 className="mb-4 text-xl font-extrabold">Featured products</h2>{products.isLoading ? <Loading /> : products.isError ? <ErrorState message="Could not load products" /> : <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{products.data?.map((p) => <ProductCard key={p._id} product={p} />)}</div>}</div>
}

export function CatalogPage() {
  const [params, setParams] = useSearchParams()
  const page = Number(params.get('page') || 1)
  const query = useQuery({
    queryKey: ['products', Object.fromEntries(params)],
    queryFn: async () => {
      const response = await api.get('/products', { params: Object.fromEntries(params) })
      return response.data.data as { products: Product[]; pagination: Pagination }
    },
  })
  const categories = useQuery({ queryKey: ['categories'], queryFn: async () => (await api.get('/categories')).data.data.categories as Category[] })
  const setFilter = (key: string, value: string) => { const next = new URLSearchParams(params); value ? next.set(key, value) : next.delete(key); next.set('page', '1'); setParams(next) }
  return <div className="container-page py-8"><div className="mb-6"><h1 className="text-3xl font-extrabold">Explore products</h1></div><div className="grid gap-6 lg:grid-cols-[240px_1fr]"><aside className="card h-fit p-4"><label className="mb-4 block text-sm font-bold">Category<select className="input mt-2" value={params.get('category') || ''} onChange={(e) => setFilter('category', e.target.value)}><option value="">All categories</option>{categories.data?.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select></label><label className="mb-4 block text-sm font-bold">Sort<select className="input mt-2" value={params.get('sort') || 'newest'} onChange={(e) => setFilter('sort', e.target.value)}><option value="newest">Newest</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option><option value="rating">Top rated</option></select></label><label className="mb-4 block text-sm font-bold">Stock<select className="input mt-2" value={params.get('inStock') || ''} onChange={(e) => setFilter('inStock', e.target.value)}><option value="">Any</option><option value="true">In stock</option><option value="false">Out of stock</option></select></label><button className="btn-secondary w-full" onClick={() => setParams({})}>Clear filters</button></aside><div>{query.isLoading ? <Loading /> : query.isError ? <ErrorState message="Could not load products" /> : query.data?.products.length ? <><div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{query.data.products.map((p) => <ProductCard key={p._id} product={p} />)}</div><PaginationBar pagination={query.data.pagination} page={page} setPage={(p) => setFilter('page', String(p))} /></> : <EmptyState title="No products found" description="Try changing filters or search terms." />}</div></div></div>
}

function PaginationBar({ pagination, page, setPage }: { pagination: Pagination; page: number; setPage: (page: number) => void }) {
  if (pagination.pages <= 1) return null
  return <div className="mt-6 flex justify-center gap-2"><button className="btn-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span className="flex items-center px-3 text-sm">Page {page} of {pagination.pages}</span><button className="btn-secondary" disabled={page >= pagination.pages} onClick={() => setPage(page + 1)}>Next</button></div>
}

export function ProductPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const user = useAuth((state) => state.user)
  const queryClient = useQueryClient()
  const product = useQuery({ queryKey: ['product', id], queryFn: async () => (await api.get(`/products/${id}`)).data.data.product as Product })
  const categories = useQuery({ queryKey: ['categories'], queryFn: async () => (await api.get('/categories')).data.data.categories as Category[] })
  const wishlist = useQuery({
    queryKey: ['wishlist'],
    queryFn: async () => (await api.get('/wishlist')).data.data.wishlist as { products: Product[] },
    enabled: user?.role === 'CUSTOMER',
  })
  const reviews = useQuery({ queryKey: ['reviews', id], queryFn: async () => (await api.get(`/reviews/product/${id}`, { params: { limit: 20 } })).data.data as { reviews: Array<{ _id: string; rating: number; comment: string; customer?: { name: string } }>; pagination: Pagination } })
  const cartMutation = useMutation({ mutationFn: () => api.post('/cart/items', { productId: id, quantity: 1 }), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cart'] }) })
  const isWishlisted = wishlist.data?.products.some((saved) => saved._id === id) ?? false
  const wishMutation = useMutation({
    mutationFn: () => isWishlisted ? api.delete(`/wishlist/${id}`) : api.post(`/wishlist/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['wishlist'] }),
  })
  const reviewMutation = useMutation({ mutationFn: (body: { rating: number; comment: string }) => api.post(`/reviews/product/${id}`, body), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['reviews', id] }); queryClient.invalidateQueries({ queryKey: ['product', id] }) } })
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  if (product.isLoading) return <Loading />
  if (product.isError) return <div className="container-page py-8"><ErrorState message="Product not found" /></div>
  const p = product.data!
  const categoryId = typeof p.category === 'string' ? p.category : p.category._id
  const categoryName = typeof p.category === 'string'
    ? categories.data?.find((category) => category._id === categoryId)?.name || 'Product'
    : p.category.name
  const sellerName = typeof p.seller === 'string'
    ? 'ShopSphere seller'
    : p.seller.sellerProfile?.storeName || p.seller.name

  return (
    <div className="container-page py-8">
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="card aspect-square overflow-hidden bg-slate-100">
          {p.images?.[0]?.url
            ? <img src={p.images[0].url} alt={p.name} className="h-full w-full object-cover" />
            : <div className="flex h-full items-center justify-center text-slate-400">No image</div>}
        </div>
        <div>
          <p className="text-sm font-bold uppercase tracking-wide text-emerald-700">{categoryName}</p>
          <h1 className="mt-2 text-3xl font-extrabold">{p.name}</h1>
          <p className="mt-2 text-emerald-700">{p.ratingsAverage.toFixed(1)} ★ ({p.ratingsCount} reviews)</p>
          <p className="mt-5 text-3xl font-extrabold">₹{p.price.toLocaleString('en-IN')}</p>
          <p className="mt-5 leading-7 text-slate-600">{p.description}</p>
          <p className={`mt-4 text-sm font-bold ${p.stock > 0 ? 'text-emerald-700' : 'text-red-600'}`}>
            {p.stock > 0 ? `${p.stock} in stock` : 'Out of stock'}
          </p>
          <div className="mt-6 flex gap-3">
            <button className="btn-primary flex-1" disabled={p.stock <= 0 || cartMutation.isPending} onClick={() => cartMutation.mutate()}>
              <ShoppingCart size={18} />{cartMutation.isPending ? 'Adding...' : 'Add to cart'}
            </button>
            <button
              className="btn-secondary"
              aria-pressed={isWishlisted}
              disabled={wishMutation.isPending}
              onClick={() => user?.role === 'CUSTOMER' ? wishMutation.mutate() : navigate('/login')}
            >
              <Heart size={18} fill={isWishlisted ? 'currentColor' : 'none'} />
              {user?.role === 'CUSTOMER' ? (isWishlisted ? 'Saved' : 'Add to wishlist') : 'Login to save'}
            </button>
          </div>
          {cartMutation.isSuccess && <p className="mt-3 text-sm font-semibold text-emerald-700">Added to cart</p>}
          {cartMutation.isError && <p className="mt-3 text-sm text-red-600">Could not add this product to your cart.</p>}
          {wishMutation.isError && <p className="mt-3 text-sm text-red-600">Could not update your wishlist. Please try again.</p>}
        </div>
      </div>

      <section className="card mt-8 p-5">
        <h2 className="mb-4 text-xl font-extrabold">Product details</h2>
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          <div><dt className="text-slate-500">Category</dt><dd className="mt-1 font-semibold">{categoryName}</dd></div>
          <div><dt className="text-slate-500">Sold by</dt><dd className="mt-1 font-semibold">{sellerName}</dd></div>
          <div><dt className="text-slate-500">Product ID</dt><dd className="mt-1 font-semibold">{p._id}</dd></div>
          <div><dt className="text-slate-500">Availability</dt><dd className="mt-1 font-semibold">{p.stock > 0 ? `In stock (${p.stock} available)` : 'Currently unavailable'}</dd></div>
          <div className="sm:col-span-2"><dt className="text-slate-500">Description</dt><dd className="mt-1 leading-6">{p.description}</dd></div>
        </dl>
      </section>

      <section className="mt-10">
        <h2 className="mb-4 text-2xl font-extrabold">Reviews</h2>
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-3">
            {reviews.data?.reviews.length
              ? reviews.data.reviews.map((review) => (
                <article key={review._id} className="card p-4">
                  <b>{review.customer?.name || 'Customer'}</b>
                  <p className="text-sm text-amber-600">{review.rating} ★</p>
                  <p className="mt-2 text-slate-600">{review.comment}</p>
                </article>
              ))
              : <EmptyState title="No reviews yet" description="Reviews can be submitted after a delivered order." />}
          </div>
          <form className="card h-fit p-4" onSubmit={(event) => { event.preventDefault(); reviewMutation.mutate({ rating, comment }) }}>
            <h3 className="mb-3 font-bold">Write a review</h3>
            <label className="block text-sm">Rating
              <select className="input mt-1" value={rating} onChange={(event) => setRating(Number(event.target.value))}>
                {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} stars</option>)}
              </select>
            </label>
            <textarea className="input mt-3 min-h-24" placeholder="Comment" value={comment} onChange={(event) => setComment(event.target.value)} />
            <button className="btn-primary mt-3 w-full" disabled={comment.length < 3 || reviewMutation.isPending}>Submit review</button>
            {reviewMutation.isError && <p className="mt-2 text-xs text-red-600">You must have a delivered order and cannot review twice.</p>}
          </form>
        </div>
      </section>
    </div>
  )
}

export function CartPage() {
  const queryClient = useQueryClient()
  const cart = useQuery({ queryKey: ['cart'], queryFn: async () => (await api.get('/cart')).data.data as { cart: Cart; warnings: string[] } })
  const mutate = useMutation({ mutationFn: ({ productId, quantity }: { productId: string; quantity: number }) => quantity === 0 ? api.delete(`/cart/items/${productId}`) : api.patch(`/cart/items/${productId}`, { quantity }), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cart'] }) })
  const clear = useMutation({ mutationFn: () => api.delete('/cart'), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cart'] }) })
  if (cart.isLoading) return <Loading />
  const data = cart.data
  if (!data?.cart.items.length) return <div className="container-page py-8"><EmptyState title="Your cart is empty" description="Browse the catalog and add products." action={<Link to="/catalog" className="btn-primary mt-3">Browse products</Link>} /></div>
  return <div className="container-page py-8"><h1 className="mb-6 text-3xl font-extrabold">Shopping cart</h1>{data.warnings.map((w) => <p key={w} className="mb-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{w}</p>)}<div className="grid gap-6 lg:grid-cols-[1fr_320px]"><div className="space-y-3">{data.cart.items.map((item) => <article key={item.product.id} className="card flex gap-4 p-4"><div className="h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-slate-100">{item.product.images[0]?.url && <img src={item.product.images[0].url} alt={item.product.name} className="h-full w-full object-cover" />}</div><div className="flex-1"><Link to={`/products/${item.product.id}`} className="font-bold">{item.product.name}</Link><p className="text-sm text-slate-500">{item.seller.storeName}</p><p className="mt-2 text-sm text-slate-600">₹{item.product.price.toLocaleString('en-IN')} each</p><p className="mt-1 font-bold text-emerald-700">Line total: ₹{item.lineTotal.toLocaleString('en-IN')}</p><div className="mt-3 flex items-center gap-2"><button aria-label={`Decrease ${item.product.name} quantity`} className="rounded border p-1" onClick={() => mutate.mutate({ productId: item.product.id, quantity: item.quantity - 1 })}><Minus size={14} /></button><span className="w-8 text-center text-sm">{item.quantity}</span><button aria-label={`Increase ${item.product.name} quantity`} className="rounded border p-1" disabled={item.quantity >= item.product.stock} onClick={() => mutate.mutate({ productId: item.product.id, quantity: item.quantity + 1 })}><Plus size={14} /></button><button aria-label={`Remove ${item.product.name}`} className="ml-2 text-red-500" onClick={() => mutate.mutate({ productId: item.product.id, quantity: 0 })}><Trash2 size={17} /></button></div></div></article>)}</div><aside className="card h-fit p-5"><h2 className="font-extrabold">Order summary</h2><div className="my-4 flex justify-between"><span>Items ({data.cart.totalItems})</span><span>{data.cart.items.length} products</span></div><div className="flex justify-between border-t pt-4"><span className="font-bold">Total amount</span><b className="text-lg text-emerald-700">₹{data.cart.subtotal.toLocaleString('en-IN')}</b></div><p className="mt-2 text-xs text-slate-500">Shipping and any applicable charges are shown at checkout.</p><Link to="/checkout" className="btn-primary mt-4 w-full">Checkout</Link><button className="mt-3 w-full text-sm text-red-600" disabled={clear.isPending} onClick={() => clear.mutate()}>Clear cart</button></aside></div></div>
}

export function WishlistPage() {
  const queryClient = useQueryClient()
  const query = useQuery({ queryKey: ['wishlist'], queryFn: async () => (await api.get('/wishlist')).data.data.wishlist as { products: Product[] } })
  const remove = useMutation({ mutationFn: (id: string) => api.delete(`/wishlist/${id}`), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['wishlist'] }) })
  const move = useMutation({ mutationFn: (id: string) => api.post(`/wishlist/${id}/move-to-cart`), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['wishlist'] }); queryClient.invalidateQueries({ queryKey: ['cart'] }) } })
  if (query.isLoading) return <Loading />
  if (!query.data?.products.length) return <div className="container-page py-8"><EmptyState title="Your wishlist is empty" description="Save products you want to buy later." /></div>
  return <div className="container-page py-8"><h1 className="mb-6 text-3xl font-extrabold">Wishlist</h1><div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{query.data.products.map((p) => <div key={p._id} className="card overflow-hidden"><ProductCard product={p} /><div className="flex gap-2 p-3"><button className="btn-primary flex-1" disabled={p.stock < 1} onClick={() => move.mutate(p._id)}>To cart</button><button className="btn-secondary px-3" onClick={() => remove.mutate(p._id)}><Trash2 size={16} /></button></div></div>)}</div></div>
}
