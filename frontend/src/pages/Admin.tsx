import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BarChart3, Package, ShoppingBag, Users } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api } from '../lib/api'
import { Loading, EmptyState } from '../components/UI'

export function AdminLayoutPage() {
  const [tab,setTab]=useState<'overview'|'sellers'|'orders'|'complaints'>('overview')
  return <div className="container-page py-8"><div className="mb-6 flex flex-wrap gap-2"><button className={tab==='overview'?'btn-primary':'btn-secondary'} onClick={()=>setTab('overview')}><BarChart3 size={17}/>Overview</button><button className={tab==='sellers'?'btn-primary':'btn-secondary'} onClick={()=>setTab('sellers')}><Users size={17}/>Sellers</button><button className={tab==='orders'?'btn-primary':'btn-secondary'} onClick={()=>setTab('orders')}><ShoppingBag size={17}/>Orders</button><button className={tab==='complaints'?'btn-primary':'btn-secondary'} onClick={()=>setTab('complaints')}><Package size={17}/>Complaints</button></div>{tab==='overview'?<AdminOverview/>:tab==='sellers'?<AdminSellers/>:tab==='orders'?<AdminOrders/>:<AdminComplaints/>}</div>
}

function AdminOverview() {
 const q=useQuery({queryKey:['admin-analytics'],queryFn:async()=> (await api.get('/analytics/admin')).data.data as {totalUsers:number;totalSellers:{total:number;active:number;pending:number;rejected:number};totalProducts:number;totalOrders:number;totalPlatformRevenue:number;monthlyRevenueTrend:Array<{month:string;revenue:number;orders:number}>;topCategories:Array<{name:string;unitsSold:number;revenue:number}>}})
 if(q.isLoading)return <Loading/>
 if(q.isError)return <div className="card p-8 text-center">Could not load admin analytics.</div>
 const d=q.data!
 return <div><h1 className="mb-6 text-3xl font-extrabold">Admin overview</h1><div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[['Users',d.totalUsers],['Sellers',d.totalSellers.total],['Products',d.totalProducts],['Revenue',`₹${d.totalPlatformRevenue.toLocaleString('en-IN')}`]].map(([l,v])=><div key={String(l)} className="card p-5"><p className="text-sm text-slate-500">{l}</p><p className="mt-1 text-2xl font-extrabold">{v}</p></div>)}</div><div className="grid gap-6 lg:grid-cols-2"><div className="card p-5"><h2 className="mb-4 font-extrabold">Monthly revenue</h2><div className="h-72"><ResponsiveContainer width="100%" height="100%"><LineChart data={d.monthlyRevenueTrend}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="month"/><YAxis/><Tooltip/><Line dataKey="revenue" stroke="#16815a" strokeWidth={3}/></LineChart></ResponsiveContainer></div></div><div className="card p-5"><h2 className="mb-4 font-extrabold">Top categories</h2><div className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={d.topCategories}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="name"/><YAxis/><Tooltip/><Bar dataKey="unitsSold" fill="#16815a"/></BarChart></ResponsiveContainer></div></div></div></div>
}

function AdminSellers() {
 const qc=useQueryClient()
 const q=useQuery({queryKey:['pending-sellers'],queryFn:async()=> (await api.get('/admin/sellers/pending')).data.data as {count:number;sellers:Array<Record<string,unknown>>}})
 const mutation=useMutation({mutationFn:(body:{id:string;status:'APPROVED'|'REJECTED';rejectionReason?:string})=>api.patch(`/admin/sellers/${body.id}/status`,{status:body.status,rejectionReason:body.rejectionReason}),onSuccess:()=>qc.invalidateQueries({queryKey:['pending-sellers']})})
 if(q.isLoading)return <Loading/>
 if(!q.data?.sellers.length)return <EmptyState title="No pending sellers" description="Seller applications awaiting approval will appear here."/>
 return <div><h1 className="mb-6 text-2xl font-extrabold">Pending seller approvals</h1><div className="space-y-3">{q.data.sellers.map(s=>{const profile=s.sellerProfile as Record<string,string>;return <article key={String(s.id)} className="card p-5"><div className="flex flex-wrap justify-between gap-3"><div><b>{String(s.name)}</b><p className="text-sm text-slate-500">{String(s.email)}</p><p className="mt-2 text-sm"><b>{profile.storeName}</b> — {profile.storeDescription}</p></div><div className="flex gap-2"><button className="btn-primary" onClick={()=>mutation.mutate({id:String(s.id),status:'APPROVED'})}>Approve</button><button className="btn-secondary text-red-600" onClick={()=>{const reason=window.prompt('Rejection reason');if(reason&&reason.trim().length>=3)mutation.mutate({id:String(s.id),status:'REJECTED',rejectionReason:reason.trim()})}}>Reject</button></div></div></article>})}</div></div>
}

function AdminOrders() {
 const [status,setStatus]=useState('')
 const [page,setPage]=useState(1)
 const q=useQuery({queryKey:['admin-orders',status,page],queryFn:async()=> (await api.get('/orders/admin/all',{params:{paymentStatus:status||undefined,page,limit:20}})).data.data as {orders:Array<Record<string,unknown>>}})
 if(q.isLoading)return <Loading/>
 return <div><div className="mb-5 flex justify-between"><h1 className="text-2xl font-extrabold">Orders</h1><select className="input max-w-48" value={status} onChange={e=>{setStatus(e.target.value);setPage(1)}}><option value="">All payments</option><option>PENDING</option><option>PAID</option><option>FAILED</option><option>REFUNDED</option></select></div><div className="space-y-3">{q.data?.orders.map(o=><article key={String(o._id)} className="card p-4"><div className="flex flex-wrap justify-between"><b>{String(o.orderNumber)}</b><span className="text-sm font-bold text-emerald-700">{String(o.paymentStatus)}</span></div><p className="mt-2 text-sm text-slate-500">₹{Number(o.totalAmount).toLocaleString('en-IN')}</p></article>)}</div></div>
}

function AdminComplaints() {
 const qc=useQueryClient()
 const [status,setStatus]=useState('')
 const q=useQuery({queryKey:['admin-complaints',status],queryFn:async()=> (await api.get('/complaints/admin',{params:{status:status||undefined,limit:50}})).data.data as {complaints:Array<Record<string,unknown>>}})
 const resolve=useMutation({mutationFn:(body:{id:string;status:string;adminResponse?:string})=>api.patch(`/complaints/${body.id}/resolve`,{status:body.status,adminResponse:body.adminResponse}),onSuccess:()=>qc.invalidateQueries({queryKey:['admin-complaints']})})
 if(q.isLoading)return <Loading/>
 return <div><div className="mb-5 flex justify-between"><h1 className="text-2xl font-extrabold">Complaints</h1><select className="input max-w-48" value={status} onChange={e=>setStatus(e.target.value)}><option value="">All statuses</option>{['OPEN','IN_PROGRESS','RESOLVED','CLOSED'].map(s=><option key={s}>{s}</option>)}</select></div><div className="space-y-3">{q.data?.complaints.map(c=><article key={String(c._id)} className="card p-5"><div className="flex justify-between"><b>{String(c.subject)}</b><span className="text-sm text-emerald-700">{String(c.status)}</span></div><p className="mt-2 text-sm text-slate-600">{String(c.description)}</p><div className="mt-3 flex flex-wrap gap-2"><button className="btn-secondary" onClick={()=>resolve.mutate({id:String(c._id),status:'IN_PROGRESS'})}>In progress</button><button className="btn-primary" onClick={()=>{const response=window.prompt('Admin response')||undefined;resolve.mutate({id:String(c._id),status:'RESOLVED',adminResponse:response})}}>Resolve</button><button className="btn-secondary" onClick={()=>resolve.mutate({id:String(c._id),status:'CLOSED'})}>Close</button></div></article>)}</div></div>
}
