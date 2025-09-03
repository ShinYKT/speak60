'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { SupabaseClient, User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'
import { SubscriptionInfo, useSubscription } from '@/hooks/useSubscription'

interface AppContextType {
  supabase: SupabaseClient
  isLoading: boolean
  user: User | null
  isAuthenticated: boolean
  subscription: SubscriptionInfo
}

const AppContext = createContext<AppContextType | undefined>(undefined)

export function AppProvider({ children }: { children: ReactNode }) {
  const supabase = createClient()
  const [isLoading, setIsLoading] = useState(true)
  const [user, setUser] = useState<User | null>(null)
  const subscription = useSubscription(supabase, user) // Pass supabase client to the hook

  useEffect(() => {
    const getInitialUser = async () => {
      try {
        // ブラウザからはサーバー経由でセッションを取得（端末のローカル環境非依存）
        const res = await fetch('/api/auth/session', { credentials: 'include' })
        const data = await res.json()
        if (data?.isAuthenticated && data.user) {
          setUser(data.user)
        } else {
          setUser(null)
        }
      } catch (_) {
        setUser(null)
      } finally {
        setIsLoading(false)
      }
    }

    getInitialUser()

    const { data: { subscription: authSubscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })

    return () => {
      authSubscription.unsubscribe()
    }
  }, [supabase])

  const value = {
    supabase,
    isLoading,
    user,
    isAuthenticated: !!user,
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
