import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, demoMode } from '../lib/api'
import { EmptyState, Loading } from '../components/UI'

declare global { interface Window { Razorpay: new (options: Record<string, unknown>) => { open(): void } } }

export function CheckoutPage() {
  const navigate = useNavigate()
  const cart = useQuery({ queryKey: ['cart'], queryFn: async () => (await api.get('/cart')).data.data.cart as { subtotal: number; items: unknown[] } })
  const [shipping, setShipping] = useState({ fullName:'', phone:'', street:'', city:'', state:'', postalCode:'', country:'India' })
  const [error, setError] = useState('')
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('')
    try {
      if (demoMode) {
        const response = await api.post('/orders/checkout', { shippingAddress: shipping })
        await api.post('/payments/verify', {
          razorpayOrderId: response.data.data.razorpayOrder.id,
          razorpayPaymentId: 'pay_demo_success',
          razorpaySignature: 'demo_signature',
        })
        navigate('/orders')
        return
      }
      const scriptLoaded = await loadRazorpay()
      if (!scriptLoaded) { setError('Could not load Razorpay Checkout'); return }
      const response = await api.post('/orders/checkout', { shippingAddress: shipping })
      const data = response.data.data
      const razorpay = data.razorpayOrder
      const checkout = new window.Razorpay({
        key: razorpay.keyId,
        amount: razorpay.amount,
        currency: razorpay.currency,
        name: 'ShopSphere',
        description: data.order.orderNumber,
        order_id: razorpay.id,
        handler: async (payment: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }) => {
          await api.post('/payments/verify', { razorpayOrderId: payment.razorpay_order_id, razorpayPaymentId: payment.razorpay_payment_id, razorpaySignature: payment.razorpay_signature })
          navigate('/orders')
        },
        prefill: { name: shipping.fullName, contact: shipping.phone },
        theme: { color: '#16815a' },
      })
      checkout.open()
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } }).response?.data?.message || 'Checkout failed')
    }
  }
  if (cart.isLoading) return <Loading />
  if (!cart.data?.items?.length) return <div className="container-page py-8"><EmptyState title="Cart is empty" description="Add products before checkout." /></div>
  return <div className="container-page py-8"><h1 className="mb-6 text-3xl font-extrabold">Checkout</h1><form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_340px]"><div className="card grid gap-4 p-5 sm:grid-cols-2">{Object.entries(shipping).map(([key, value]) => <label key={key} className="text-sm font-bold capitalize">{key === 'postalCode' ? 'Postal code' : key.replace(/([A-Z])/g,' $1')}<input required className="input mt-1" value={value} onChange={(e) => setShipping((s) => ({ ...s, [key]: e.target.value }))} /></label>)}</div><aside className="card h-fit p-5"><h2 className="font-extrabold">Payment</h2><div className="my-4 flex justify-between"><span>Total</span><b>₹{cart.data.subtotal.toLocaleString('en-IN')}</b></div><button className="btn-primary w-full">Pay with Razorpay</button>{error && <p className="mt-3 text-sm text-red-600">{error}</p>}</aside></form></div>
}

function loadRazorpay() {
  return new Promise<boolean>((resolve) => {
    if (document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]')) return resolve(true)
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.onload = () => resolve(true)
    script.onerror = () => resolve(false)
    document.body.appendChild(script)
  })
}

export function OrdersPage() {
  const qc = useQueryClient()
  const query = useQuery({ queryKey:['orders'], queryFn: async () => (await api.get('/orders/my-orders')).data.data as { count:number; orders:Array<Record<string, unknown>> } })
  const mutation = useMutation({ mutationFn: ({ id, reason }: { id:string; reason?:string }) => api.patch(`/orders/sub-orders/${id}/cancel`, { cancellationReason:reason }), onSuccess: () => qc.invalidateQueries({ queryKey:['orders'] }) })
  if (query.isLoading) return <Loading />
  if (!query.data?.orders.length) return <div className="container-page py-8"><EmptyState title="No orders yet" description="Completed checkouts will appear here." /></div>
  return <div className="container-page py-8"><h1 className="mb-6 text-3xl font-extrabold">My orders</h1><div className="space-y-4">{query.data.orders.map((order) => <article key={String(order._id)} className="card p-5"><div className="flex flex-wrap justify-between gap-2"><div><p className="font-extrabold">{String(order.orderNumber)}</p><p className="text-sm text-slate-500">{new Date(String(order.createdAt)).toLocaleDateString()}</p></div><div className="text-right"><p className="font-bold">₹{Number(order.totalAmount).toLocaleString('en-IN')}</p><p className="text-sm text-emerald-700">{String(order.paymentStatus)}</p></div></div><div className="mt-4 grid gap-2">{((order.subOrders as Array<Record<string, unknown>>) || []).map((sub) => <div key={String(sub._id)} className="flex flex-wrap items-center justify-between rounded-lg bg-slate-50 p-3 text-sm"><span>{String(sub.subOrderNumber)} · {String(sub.status)}</span>{['PLACED','CONFIRMED'].includes(String(sub.status)) && <button disabled={mutation.isPending} onClick={() => mutation.mutate({ id:String(sub._id) })} className="text-red-600">Cancel</button>}</div>)}</div><Link to={`/orders/${String(order._id)}`} className="mt-4 inline-block text-sm font-bold text-emerald-700">View details</Link></article>)}</div></div>
}

export function OrderDetailPage() {
  const { id } = useParams()
  const query = useQuery({ queryKey:['order',id], queryFn: async () => (await api.get(`/orders/${id}`)).data.data as { order: Record<string, unknown>; subOrders:Array<Record<string, unknown>>; invoice:Record<string, unknown> } })
  const openInvoice = async () => {
    if (demoMode) {
      const html = `<html><body style="font-family:sans-serif;padding:40px"><h1>ShopSphere Invoice</h1><p>Order ${String(data.order.orderNumber)}</p><p>Thank you for your purchase.</p></body></html>`
      const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }))
      window.open(url, '_blank', 'noopener,noreferrer')
      return
    }
    const response = await api.get(`/orders/${id}`, { params: { format: 'html' }, responseType: 'blob' })
    const url = URL.createObjectURL(response.data)
    window.open(url, '_blank', 'noopener,noreferrer')
  }
  if (query.isLoading) return <Loading />
  if (query.isError) return <div className="container-page py-8"><div className="card p-8 text-center">Order not found or access denied.</div></div>
  const data = query.data!
  return <div className="container-page py-8"><h1 className="mb-6 text-3xl font-extrabold">Order {String(data.order.orderNumber)}</h1><div className="grid gap-4 lg:grid-cols-2">{data.subOrders.map((sub) => <article key={String(sub._id)} className="card p-5"><div className="flex justify-between"><b>{String(sub.subOrderNumber)}</b><span className="text-sm font-bold text-emerald-700">{String(sub.status)}</span></div>{typeof sub.trackingNumber === 'string' && <p className="mt-2 text-sm">Tracking: {sub.trackingNumber}</p>}<div className="mt-4 space-y-2">{((sub.items as Array<Record<string, unknown>>) || []).map((item,index) => <p key={index} className="text-sm">{String(item.name)} × {String(item.quantity)} · ₹{Number(item.price).toLocaleString('en-IN')}</p>)}</div><div className="mt-4 border-t pt-3 text-sm"><b>Status history</b>{((sub.statusHistory as Array<Record<string, unknown>>) || []).map((h,index) => <p key={index} className="mt-1 text-slate-500">{String(h.status)} — {h.updatedAt ? new Date(String(h.updatedAt)).toLocaleString() : ''}</p>)}</div></article>)}</div><button className="btn-secondary mt-6" onClick={openInvoice}>Open HTML invoice</button></div>
}

export function NotificationsPage() {
  const qc = useQueryClient()
  const query = useQuery({ queryKey:['notifications'], queryFn: async () => (await api.get('/notifications',{params:{limit:50}})).data.data as { notifications:Array<Record<string, unknown>>; unreadCount:number } })
  const readAll = useMutation({ mutationFn: () => api.patch('/notifications/read-all'), onSuccess: () => qc.invalidateQueries({ queryKey:['notifications'] }) })
  if (query.isLoading) return <Loading />
  return <div className="container-page py-8"><div className="mb-6 flex items-center justify-between"><h1 className="text-3xl font-extrabold">Notifications</h1><button className="btn-secondary" disabled={readAll.isPending} onClick={() => readAll.mutate()}>Mark all read</button></div><div className="space-y-3">{query.data?.notifications.length ? query.data.notifications.map((n) => <article key={String(n._id)} className={`card p-4 ${n.isRead ? '' : 'border-emerald-300'}`}><p className="font-bold">{String(n.title)}</p><p className="mt-1 text-sm text-slate-600">{String(n.message)}</p>{typeof n.link === 'string' && <Link className="mt-2 inline-block text-sm font-bold text-emerald-700" to={n.link}>View</Link>}</article>) : <EmptyState title="No notifications" description="Updates will appear here." />}</div></div>
}

export function SupportPage() {
  const qc = useQueryClient()
  const mine = useQuery({ queryKey:['complaints'], queryFn: async () => (await api.get('/complaints/my')).data.data as { complaints:Array<Record<string, unknown>> } })
  const [subject,setSubject] = useState('')
  const [description,setDescription] = useState('')
  const create = useMutation({ mutationFn: () => api.post('/complaints',{subject,description}), onSuccess: () => { setSubject(''); setDescription(''); qc.invalidateQueries({queryKey:['complaints']}) } })
  return <div className="container-page py-8"><h1 className="mb-6 text-3xl font-extrabold">Support</h1><form className="card mb-6 p-5" onSubmit={(e) => {e.preventDefault(); create.mutate()}}><h2 className="mb-4 font-extrabold">Create a ticket</h2><input className="input" placeholder="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} /><textarea className="input mt-3 min-h-28" placeholder="Describe your issue" value={description} onChange={(e) => setDescription(e.target.value)} /><button className="btn-primary mt-3" disabled={subject.length<3 || description.length<10 || create.isPending}>Submit ticket</button>{create.isError && <p className="mt-2 text-sm text-red-600">Could not create ticket.</p>}</form><div className="space-y-3">{mine.data?.complaints.map((c) => <article key={String(c._id)} className="card p-4"><div className="flex justify-between"><b>{String(c.subject)}</b><span className="text-sm text-emerald-700">{String(c.status)}</span></div><p className="mt-2 text-sm text-slate-600">{String(c.description)}</p>{typeof c.adminResponse === 'string' && <p className="mt-3 rounded bg-slate-50 p-3 text-sm">Admin: {c.adminResponse}</p>}</article>)}</div></div>
}
