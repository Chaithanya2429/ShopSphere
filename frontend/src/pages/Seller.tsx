import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { BarChart3, Package, ShoppingBag, TrendingUp } from 'lucide-react'
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, BarChart, Bar, CartesianGrid } from 'recharts'
import { api } from '../lib/api'
import { useAuth } from '../store/auth'
import { EmptyState, Loading } from '../components/UI'
import type { Category, Pagination, Product } from '../lib/types'

export function SellerPendingPage() {
  const user = useAuth((s) => s.user)
  const status = user?.sellerProfile?.approvalStatus || 'PENDING'
  return <div className="container-page py-16"><div className="card mx-auto max-w-lg p-8 text-center"><span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-bold text-amber-800">{status}</span><h1 className="mt-5 text-2xl font-extrabold">Seller approval</h1><p className="mt-3 text-slate-600">{status === 'REJECTED' ? `Your application was rejected. ${user?.sellerProfile?.rejectionReason || ''}` : 'Your seller account is pending administrator approval. Restricted seller actions are unavailable.'}</p><Link className="btn-secondary mt-6" to="/">Return home</Link></div></div>
}

export function SellerLayoutPage() {
  const [active,setActive] = useState<'dashboard'|'products'|'orders'>('dashboard')
  return <div className="container-page py-8"><div className="mb-6 flex flex-wrap gap-2"><button className={active==='dashboard'?'btn-primary':'btn-secondary'} onClick={() => setActive('dashboard')}><BarChart3 size={17}/>Analytics</button><button className={active==='products'?'btn-primary':'btn-secondary'} onClick={() => setActive('products')}><Package size={17}/>Products</button><button className={active==='orders'?'btn-primary':'btn-secondary'} onClick={() => setActive('orders')}><ShoppingBag size={17}/>Orders</button></div>{active==='dashboard'?<SellerAnalytics/>:active==='products'?<SellerProducts/>:<SellerOrders/>}</div>
}

function SellerAnalytics() {
  const query = useQuery({queryKey:['seller-analytics'],queryFn:async () => (await api.get('/analytics/seller')).data.data as {totalProducts:number;totalRevenue:number;pendingOrdersCount:number;monthlySales:Array<{month:string;revenue:number;orders:number}>;bestSellingProducts:Array<{name:string;unitsSold:number;revenue:number}>;lowStockProducts:Array<{name:string;stock:number}>}})
  if(query.isLoading)return <Loading/>
  if(query.isError)return <div className="card p-8 text-center">Could not load seller analytics.</div>
  const d=query.data!
  return <div><h1 className="mb-6 text-3xl font-extrabold">Seller analytics</h1><div className="mb-6 grid gap-4 sm:grid-cols-3"><Metric icon={<Package/>} label="Products" value={d.totalProducts}/><Metric icon={<TrendingUp/>} label="Revenue" value={`₹${d.totalRevenue.toLocaleString('en-IN')}`}/><Metric icon={<ShoppingBag/>} label="Pending orders" value={d.pendingOrdersCount}/></div><div className="grid gap-6 lg:grid-cols-2"><div className="card p-5"><h2 className="mb-4 font-extrabold">Monthly sales</h2><div className="h-72"><ResponsiveContainer width="100%" height="100%"><LineChart data={d.monthlySales}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="month"/><YAxis/><Tooltip/><Line type="monotone" dataKey="revenue" stroke="#16815a" strokeWidth={3}/></LineChart></ResponsiveContainer></div></div><div className="card p-5"><h2 className="mb-4 font-extrabold">Best selling products</h2><div className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={d.bestSellingProducts}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="name"/><YAxis/><Tooltip/><Bar dataKey="unitsSold" fill="#16815a"/></BarChart></ResponsiveContainer></div></div></div>{d.lowStockProducts.length>0&&<div className="card mt-6 p-5"><h2 className="mb-3 font-extrabold">Low stock</h2>{d.lowStockProducts.map((p,i)=><p key={i} className="border-t py-2 text-sm">{p.name} — <b>{p.stock}</b> remaining</p>)}</div>}</div>
}
function Metric({icon,label,value}:{icon:React.ReactNode;label:string;value:string|number}){return <div className="card flex items-center gap-4 p-5"><span className="rounded-lg bg-emerald-50 p-3 text-emerald-700">{icon}</span><div><p className="text-sm text-slate-500">{label}</p><p className="text-2xl font-extrabold">{value}</p></div></div>}

function SellerProducts() {
  const qc=useQueryClient()
  const [editing,setEditing]=useState<Product|null>(null)
  const [show,setShow]=useState(false)
  const products=useQuery({queryKey:['seller-products'],queryFn:async()=>{const u=useAuth.getState().user;const r=await api.get('/products',{params:{seller:u?.id,limit:50}});return r.data.data as {products:Product[];pagination:Pagination}}})
  const categories=useQuery({queryKey:['categories'],queryFn:async()=> (await api.get('/categories')).data.data.categories as Category[]})
  const remove=useMutation({mutationFn:(id:string)=>api.delete(`/products/${id}`),onSuccess:()=>qc.invalidateQueries({queryKey:['seller-products']})})
  if(products.isLoading)return <Loading/>
  return <div><div className="mb-5 flex justify-between"><h1 className="text-2xl font-extrabold">My products</h1><button className="btn-primary" onClick={()=>{setEditing(null);setShow(true)}}>Add product</button></div>{show&&<ProductForm categories={categories.data||[]} product={editing} onClose={()=>setShow(false)} onSaved={()=>{setShow(false);qc.invalidateQueries({queryKey:['seller-products']})}}/>}{products.data?.products.length?<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{products.data.products.map(p=><article key={p._id} className="card p-4"><div className="aspect-[3/2] overflow-hidden rounded-lg bg-slate-100">{p.images[0]?.url&&<img src={p.images[0].url} className="h-full w-full object-cover"/>}</div><h3 className="mt-3 font-bold">{p.name}</h3><p className="text-sm text-slate-500">₹{p.price} · {p.stock} in stock</p><div className="mt-3 flex gap-2"><button className="btn-secondary flex-1" onClick={()=>{setEditing(p);setShow(true)}}>Edit</button><button className="btn-secondary text-red-600" onClick={()=>remove.mutate(p._id)}>Delete</button></div></article>)}</div>:<EmptyState title="No products" description="Add your first product."/>}</div>
}

function ProductForm({categories,product,onClose,onSaved}:{categories:Category[];product:Product|null;onClose():void;onSaved():void}) {
  const [category,setCategory]=useState(typeof product?.category==='string'?product.category:(product?.category as Category|undefined)?._id||'')
  const [name,setName]=useState(product?.name||'')
  const [description,setDescription]=useState(product?.description||'')
  const [price,setPrice]=useState(product?.price||0)
  const [stock,setStock]=useState(product?.stock||0)
  const [isActive,setIsActive]=useState(product?.isActive??true)
  const [files,setFiles]=useState<FileList|null>(null)
  const [error,setError]=useState('')
  const mutation=useMutation({mutationFn:async()=>{const fd=new FormData();fd.set('category',category);fd.set('name',name);fd.set('description',description);fd.set('price',String(price));fd.set('stock',String(stock));fd.set('isActive',String(isActive));Array.from(files||[]).slice(0,5).forEach(f=>fd.append('images',f));return product?api.patch(`/products/${product._id}`,fd,{headers:{'Content-Type':'multipart/form-data'}}):api.post('/products',fd,{headers:{'Content-Type':'multipart/form-data'}})},onSuccess:onSaved,onError:(err:unknown)=>setError((err as {response?:{data?:{message?:string}}}).response?.data?.message||'Save failed')})
  return <div className="card mb-6 p-5"><div className="mb-4 flex justify-between"><h2 className="font-extrabold">{product?'Edit product':'Add product'}</h2><button onClick={onClose}>Close</button></div><form className="grid gap-3 sm:grid-cols-2" onSubmit={(e)=>{e.preventDefault();mutation.mutate()}}><input className="input" placeholder="Product name" value={name} onChange={e=>setName(e.target.value)} required/><select className="input" value={category} onChange={e=>setCategory(e.target.value)} required><option value="">Category</option>{categories.map(c=><option key={c._id} value={c._id}>{c.name}</option>)}</select><textarea className="input sm:col-span-2" placeholder="Description" value={description} onChange={e=>setDescription(e.target.value)} required/><input className="input" type="number" min="0" value={price} onChange={e=>setPrice(Number(e.target.value))} required/><input className="input" type="number" min="0" value={stock} onChange={e=>setStock(Number(e.target.value))} required/><label className="text-sm font-bold">Images (up to 5, 2MB each)<input className="input mt-1" type="file" accept="image/*" multiple onChange={e=>setFiles(e.target.files)}/></label><label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" checked={isActive} onChange={e=>setIsActive(e.target.checked)}/>Active</label><button className="btn-primary sm:col-span-2" disabled={mutation.isPending}>Save product</button>{error&&<p className="text-sm text-red-600 sm:col-span-2">{error}</p>}</form></div>
}

function SellerOrders() {
  const qc=useQueryClient()
  const [status,setStatus]=useState('')
  const [page,setPage]=useState(1)
  const orders=useQuery({queryKey:['seller-orders',status,page],queryFn:async()=> (await api.get('/orders/seller/manage',{params:{status:status||undefined,page,limit:12}})).data.data as {subOrders:Array<Record<string, unknown>>;pagination:Pagination}})
  const update=useMutation({mutationFn:(body:{id:string;status:string;trackingNumber?:string})=>api.patch(`/orders/seller/sub-orders/${body.id}/status`,{status:body.status,trackingNumber:body.trackingNumber}),onSuccess:()=>qc.invalidateQueries({queryKey:['seller-orders']})})
  if(orders.isLoading)return <Loading/>
  return <div><div className="mb-5 flex items-center justify-between"><h1 className="text-2xl font-extrabold">Orders</h1><select className="input max-w-48" value={status} onChange={e=>{setStatus(e.target.value);setPage(1)}}><option value="">All statuses</option>{['PLACED','CONFIRMED','PROCESSING','SHIPPED','DELIVERED','CANCELLED','REFUND_REQUESTED','REFUNDED'].map(s=><option key={s}>{s}</option>)}</select></div><div className="space-y-3">{orders.data?.subOrders.map((sub)=><article key={String(sub._id)} className="card p-4"><div className="flex flex-wrap justify-between gap-2"><b>{String(sub.subOrderNumber)}</b><span className="text-sm font-bold text-emerald-700">{String(sub.status)}</span></div><p className="mt-2 text-sm text-slate-500">Subtotal: ₹{Number(sub.subTotal).toLocaleString('en-IN')}</p>{!['CANCELLED','DELIVERED','REFUNDED','REFUND_REQUESTED'].includes(String(sub.status))&&<OrderStatusUpdate sub={sub} onUpdate={(status,tracking)=>update.mutate({id:String(sub._id),status,trackingNumber:tracking})}/>} </article>)}</div></div>
}

function OrderStatusUpdate({sub,onUpdate}:{sub:Record<string,unknown>;onUpdate(status:string,tracking?:string):void}) {
  const current=String(sub.status); const next=current==='PLACED'?'CONFIRMED':current==='CONFIRMED'?'PROCESSING':current==='PROCESSING'?'SHIPPED':current==='SHIPPED'?'DELIVERED':''
  const [tracking,setTracking]=useState('')
  if(!next)return null
  return <div className="mt-3 flex flex-wrap gap-2"><input className="input max-w-64" placeholder="Tracking number (optional)" value={tracking} onChange={e=>setTracking(e.target.value)}/><button className="btn-primary" onClick={()=>onUpdate(next,tracking||undefined)}>Mark {next}</button></div>
}
