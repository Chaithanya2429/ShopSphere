import { create } from 'zustand'
import { setAccessToken } from '../lib/api'

export type Role = 'CUSTOMER' | 'SELLER' | 'ADMIN'

export interface SellerProfile {
  storeName: string
  storeDescription: string
  gstNumber?: string
  approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED'
  rejectionReason?: string
}

export interface User {
  id: string
  name: string
  email: string
  role: Role
  isActive: boolean
  sellerProfile?: SellerProfile
  createdAt?: string
  updatedAt?: string
}

interface AuthState {
  user: User | null
  accessToken: string | null
  bootstrapped: boolean
  setSession: (user: User, token: string) => void
  setUser: (user: User | null) => void
  clearSession: () => void
  setBootstrapped: (value: boolean) => void
}

export const useAuth = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  bootstrapped: false,
  setSession: (user, token) => {
    setAccessToken(token)
    set({ user, accessToken: token, bootstrapped: true })
  },
  setUser: (user) => set({ user, bootstrapped: true }),
  clearSession: () => {
    setAccessToken(null)
    set({ user: null, accessToken: null, bootstrapped: true })
  },
  setBootstrapped: (value) => set({ bootstrapped: value }),
}))
