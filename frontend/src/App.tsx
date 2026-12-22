import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { RoleGuard } from './components/RoleGuard'
import { LoginPage, RegisterPage } from './pages/Auth'
import { CartPage, CatalogPage, HomePage, ProductPage, WishlistPage } from './pages/Customer'
import { CheckoutPage, NotificationsPage, OrderDetailPage, OrdersPage, SupportPage } from './pages/CustomerExtras'
import { SellerLayoutPage, SellerPendingPage } from './pages/Seller'
import { AdminLayoutPage } from './pages/Admin'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="/catalog" element={<CatalogPage />} />
        <Route path="/products/:id" element={<ProductPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route element={<RoleGuard roles={['CUSTOMER']} />}>
          <Route path="/cart" element={<CartPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/orders/:id" element={<OrderDetailPage />} />
          <Route path="/support" element={<SupportPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
        </Route>

        <Route path="/seller/pending" element={<SellerPendingPage />} />
        <Route element={<RoleGuard roles={['SELLER']} approvedSeller />}>
          <Route path="/seller" element={<SellerLayoutPage />} />
        </Route>

        <Route element={<RoleGuard roles={['ADMIN']} />}>
          <Route path="/admin" element={<AdminLayoutPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
