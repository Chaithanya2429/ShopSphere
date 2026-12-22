import { Link } from 'react-router-dom'
import { AlertCircle, LoaderCircle } from 'lucide-react'

export function Loading({ label = 'Loading...' }: { label?: string }) {
  return <div className="flex min-h-40 items-center justify-center gap-2 text-sm text-slate-500"><LoaderCircle className="animate-spin" size={18} />{label}</div>
}

export function ErrorState({ message, action }: { message: string; action?: React.ReactNode }) {
  return <div className="card flex flex-col items-center gap-3 p-8 text-center"><AlertCircle className="text-red-500" /><p className="font-semibold">{message}</p>{action}</div>
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return <div className="card flex flex-col items-center gap-2 p-10 text-center"><h3 className="text-lg font-bold">{title}</h3><p className="text-sm text-slate-500">{description}</p>{action}</div>
}

export function ProductCard({ product }: { product: import('../lib/types').Product }) {
  return (
    <Link to={`/products/${product._id}`} className="card group overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className="aspect-[4/3] bg-slate-100">
        {product.images?.[0]?.url ? <img src={product.images[0].url} alt={product.name} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-slate-400">No image</div>}
      </div>
      <div className="p-4">
        <h3 className="line-clamp-1 font-bold group-hover:text-emerald-700">{product.name}</h3>
        <div className="mt-2 flex items-center justify-between">
          <span className="text-lg font-extrabold text-emerald-700">₹{product.price.toLocaleString('en-IN')}</span>
          <span className="text-xs text-slate-500">{product.ratingsAverage?.toFixed(1) ?? '0.0'} ★</span>
        </div>
        <p className={`mt-2 text-xs font-semibold ${product.stock > 0 ? 'text-emerald-700' : 'text-red-600'}`}>{product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}</p>
      </div>
    </Link>
  )
}
