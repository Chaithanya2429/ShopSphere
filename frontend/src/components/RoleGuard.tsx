import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../store/auth'
import type { Role } from '../store/auth'
import { Loading } from './UI'

export function RoleGuard({ roles, approvedSeller = false }: { roles: Role[]; approvedSeller?: boolean }) {
  const { user, bootstrapped } = useAuth()
  if (!bootstrapped) return <Loading label="Restoring session..." />
  if (!user) return <Navigate to="/login" replace />
  if (!roles.includes(user.role)) return <Navigate to="/" replace />
  if (approvedSeller && user.role === 'SELLER' && user.sellerProfile?.approvalStatus !== 'APPROVED') {
    return <Navigate to="/seller/pending" replace />
  }
  return <Outlet />
}
