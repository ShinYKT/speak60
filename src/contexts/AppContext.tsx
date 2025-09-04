'use client'

import { createContext, useContext, useState, ReactNode } from 'react'
import { useSession } from 'next-auth/react'

interface SubscriptionInfo {
  isActive: boolean
  planType: 'free' | 'starter' | 'basic' | 'premium'
  canAttempt: boolean
  isLoading: boolean
  loading?: boolean
}

interface AppContextType {
  isLoading: boolean
  user: { id: string; email: string } | null
  isAuthenticated: boolean
  subscription: SubscriptionInfo
}

const AppContext = createContext<AppContextType | undefined>(undefined)

export function AppProvider({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession()
  const [subscription] = useState<SubscriptionInfo>({
    isActive: true,
    planType: 'basic',
    canAttempt: true,
    isLoading: false,
    loading: false,
  })

  const value: AppContextType = {
    isLoading: status === 'loading',
    user: session?.user ? { id: (session.user as any).id ?? '', email: session.user.email ?? '' } : null,
    isAuthenticated: !!session?.user,
    subscription,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useAppContext() {
  const context = useContext(AppContext)
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider')
  }
  return context
}
