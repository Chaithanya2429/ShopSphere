import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Bell, LogOut, Menu, Search, ShoppingCart, Store, Heart, X } from 'lucide-react'
import { api } from '../lib/api'
import { useAuth } from '../store/auth'

export function Layout() {
  const { user, clearSession } = useAuth()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const value = new FormData(event.currentTarget).get('search')?.toString().trim()
    navigate(value ? `/catalog?search=${encodeURIComponent(value)}` : '/catalog')
  }

  useEffect(() => {
    api.get('/auth/me')
      .then((r) => useAuth.getState().setUser(r.data.data.user))
      .catch(() => useAuth.getState().setBootstrapped(true))
  }, [])

  const logout = async () => {
    await api.post('/auth/logout').catch(() => undefined)
    clearSession()
    navigate('/')
  }

  const dashboard = user?.role === 'ADMIN' ? '/admin' : user?.role === 'SELLER' ? '/seller' : null

  return (
    <div className="min-h-screen bg-[#f7f9f7]">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="container-page flex h-16 items-center gap-4">
          <button className="md:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu /></button>
          <Link to="/" className="flex items-center gap-2 text-xl font-extrabold text-emerald-700"><Store />ShopSphere</Link>
          <div className="mx-auto hidden w-full max-w-xl md:block">
            <form onSubmit={submitSearch} className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input name="search" className="input pl-10" placeholder="Search products..." aria-label="Search products" />
            </form>
          </div>
          <nav className="hidden items-center gap-2 md:flex">
            {user?.role === 'CUSTOMER' && <><Link to="/wishlist" className="rounded-lg p-2 hover:bg-slate-100" title="Wishlist"><Heart size={20} /></Link><Link to="/cart" className="rounded-lg p-2 hover:bg-slate-100" title="Cart"><ShoppingCart size={20} /></Link><Link to="/notifications" className="rounded-lg p-2 hover:bg-slate-100" title="Notifications"><Bell size={20} /></Link></>}
            {dashboard && <Link to={dashboard} className="btn-secondary">Dashboard</Link>}
            {user ? <button onClick={logout} className="rounded-lg p-2 hover:bg-slate-100" title="Logout"><LogOut size={20} /></button> : <><Link to="/login" className="btn-secondary">Login</Link><Link to="/register" className="btn-primary">Sign up</Link></>}
          </nav>
        </div>
      </header>
      {open && <div className="fixed inset-0 z-50 bg-black/30 md:hidden" onClick={() => setOpen(false)}><aside className="h-full w-72 bg-white p-5" onClick={(e) => e.stopPropagation()}><div className="mb-6 flex justify-between"><b>Menu</b><button onClick={() => setOpen(false)}><X /></button></div><div className="flex flex-col gap-2"><NavLink onClick={() => setOpen(false)} to="/catalog" className="rounded-lg p-3 hover:bg-slate-100">Catalog</NavLink>{user?.role === 'CUSTOMER' && <><NavLink onClick={() => setOpen(false)} to="/cart" className="rounded-lg p-3 hover:bg-slate-100">Cart</NavLink><NavLink onClick={() => setOpen(false)} to="/wishlist" className="rounded-lg p-3 hover:bg-slate-100">Wishlist</NavLink><NavLink onClick={() => setOpen(false)} to="/orders" className="rounded-lg p-3 hover:bg-slate-100">Orders</NavLink><NavLink onClick={() => setOpen(false)} to="/support" className="rounded-lg p-3 hover:bg-slate-100">Support</NavLink></>}{dashboard && <NavLink onClick={() => setOpen(false)} to={dashboard} className="rounded-lg p-3 hover:bg-slate-100">Dashboard</NavLink>}{user ? <button onClick={logout} className="rounded-lg p-3 text-left hover:bg-slate-100">Logout</button> : <><Link onClick={() => setOpen(false)} to="/login" className="rounded-lg p-3">Login</Link><Link onClick={() => setOpen(false)} to="/register" className="rounded-lg p-3">Register</Link></>}</div></aside></div>}
      <main>
        <div className="md:hidden border-b border-slate-200 bg-white px-4 py-3">
          <form onSubmit={submitSearch} className="relative mx-auto max-w-xl">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input name="search" className="input pl-10" placeholder="Search products..." aria-label="Search products" />
          </form>
        </div>
        <Outlet />
      </main>
      <footer className="mt-10 border-t border-slate-200 bg-white">
        <div className="container-page flex flex-col gap-3 py-6 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} ShopSphere. All rights reserved.</p>
          <nav className="flex gap-5" aria-label="Footer navigation">
            <Link to="/catalog" className="hover:text-emerald-700">Products</Link>
            <Link to="/support" className="hover:text-emerald-700">Support</Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}
