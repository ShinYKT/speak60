'use client'

import { useState, useEffect } from 'react'
import { User, SupabaseClient } from '@supabase/supabase-js'

export interface SubscriptionInfo {
  isActive: boolean
  planType: 'free' | 'starter' | 'basic' | 'premium'
  canAttempt: boolean
  isLoading: boolean
}

// The hook now accepts a Supabase client and a user object
export function useSubscription(supabase: SupabaseClient, user: User | null): SubscriptionInfo {
  const [subscription, setSubscription] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (!user) {
      setIsLoading(false)
      return
    }

    const fetchSubscription = async () => {
      setIsLoading(true)
      try {
        const { data, error } = await supabase
          .from('subscriptions')
          .select('*')
          .eq('user_id', user.id)
          .in('status', ['trialing', 'active'])
          .single()

        if (error && error.code !== 'PGRST116') { // PGRST116 = no rows found
          throw error
        }
        setSubscription(data)
      } catch (error) {
        console.error('Error fetching subscription:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchSubscription()
  }, [user, supabase])

  const isActive = !!subscription && ['trialing', 'active'].includes(subscription.status)
  
  const planType = isActive ? (subscription.plan_id === 'premium' ? 'premium' : 'basic') : 'free'
  
  const canAttempt = isActive

  return {
    isActive,
    planType,
    canAttempt,
    isLoading,
  }
}