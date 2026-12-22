import { useForm } from 'react-hook-form'
import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../store/auth'
import { demoMode } from '../lib/api'

const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) })
const customerSchema = z.object({ name: z.string().min(2).max(100), email: z.string().email(), password: z.string().min(8).max(72) })
const sellerSchema = customerSchema.extend({ storeName: z.string().min(2).max(100), storeDescription: z.string().min(10).max(1000), gstNumber: z.string().max(30).optional() })

export function LoginPage() {
  const navigate = useNavigate()
  const form = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) })
  const submit = form.handleSubmit(async (values) => {
    try {
      const response = await api.post('/auth/login', values)
      useAuth.getState().setSession(response.data.data.user, response.data.data.accessToken)
      const role = response.data.data.user.role
      navigate(role === 'ADMIN' ? '/admin' : role === 'SELLER' ? '/seller' : '/')
    } catch (error: unknown) {
      form.setError('root', { message: (error as { response?: { data?: { message?: string } } }).response?.data?.message || 'Login failed' })
    }
  })
  return <AuthShell title="Welcome back"><form onSubmit={submit} className="space-y-4"><Field label="Email" error={form.formState.errors.email?.message}><input className="input" type="email" placeholder={demoMode ? 'customer@shopsphere.local' : undefined} {...form.register('email')} /></Field><Field label="Password" error={form.formState.errors.password?.message}><input className="input" type="password" placeholder={demoMode ? 'Any password' : undefined} {...form.register('password')} /></Field>{form.formState.errors.root && <p className="text-sm text-red-600">{form.formState.errors.root.message}</p>}<button className="btn-primary w-full" disabled={form.formState.isSubmitting}>Login</button></form>{demoMode && <div className="mt-5 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-800"><b>Demo accounts:</b><br />customer@shopsphere.local<br />seller@shopsphere.local<br />admin@shopsphere.local</div>}<p className="mt-5 text-center text-sm">New to ShopSphere? <Link className="font-bold text-emerald-700" to="/register">Create account</Link></p></AuthShell>
}

export function RegisterPage() {
  const navigate = useNavigate()
  const [seller, setSeller] = useState(false)
  const form = useForm<z.infer<typeof sellerSchema>>()
  const submit = form.handleSubmit(async (values) => {
    try {
      await api.post(seller ? '/auth/register-seller' : '/auth/register', values)
      navigate(seller ? '/seller/pending' : '/login')
    } catch (error: unknown) {
      form.setError('root', { message: (error as { response?: { data?: { message?: string } } }).response?.data?.message || 'Registration failed' })
    }
  })
  return <AuthShell title={seller ? 'Register your store' : 'Create your account'}><div className="mb-5 grid grid-cols-2 gap-2"><button type="button" className={seller ? 'btn-secondary' : 'btn-primary'} onClick={() => setSeller(false)}>Customer</button><button type="button" className={seller ? 'btn-primary' : 'btn-secondary'} onClick={() => setSeller(true)}>Seller</button></div><form onSubmit={submit} className="space-y-3"><Field label="Name" error={form.formState.errors.name?.message}><input className="input" {...form.register('name')} /></Field><Field label="Email" error={form.formState.errors.email?.message}><input className="input" type="email" {...form.register('email')} /></Field><Field label="Password" error={form.formState.errors.password?.message}><input className="input" type="password" {...form.register('password')} /></Field>{seller && <><Field label="Store name"><input className="input" {...form.register('storeName')} /></Field><Field label="Store description"><textarea className="input min-h-24" {...form.register('storeDescription')} /></Field><Field label="GST number (optional)"><input className="input" {...form.register('gstNumber')} /></Field></>} {form.formState.errors.root && <p className="text-sm text-red-600">{form.formState.errors.root.message}</p>}<button className="btn-primary w-full" disabled={form.formState.isSubmitting}>Register</button></form></AuthShell>
}

function AuthShell({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="flex min-h-[calc(100vh-64px)] items-center justify-center px-4 py-10"><div className="card w-full max-w-md p-6 sm:p-8"><h1 className="mb-6 text-center text-2xl font-extrabold">{title}</h1>{children}</div></div>
}
function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return <label className="block text-sm font-semibold">{label}<div className="mt-1">{children}</div>{error && <span className="mt-1 block text-xs text-red-600">{error}</span>}</label>
}
