'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/hooks/useAuth'

interface SubscriptionData {
  isActive: boolean
  isLoading: boolean
  subscription: any | null
  error: string | null
  canAttempt: boolean
  attemptsRemaining: number
  planType: 'free' | 'premium'
  currentPeriodEnd: Date | null
}

export function useSubscription(): SubscriptionData {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth()
  const [subscription, setSubscription] = useState<any | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let isMounted = true

    const fetchSubscription = async () => {
      if (authLoading) return
      
      setIsLoading(true)
      setError(null)

      try {
        if (!isAuthenticated || !user) {
          // Anonymous user - always free plan
          if (isMounted) {
            setSubscription(null)
            setIsLoading(false)
          }
          return
        }

        // Fetch user subscription status
        const response = await fetch('/api/subscription/status', {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        })

        if (!response.ok) {
          if (response.status === 404) {
            // No subscription found - this is normal for new users
            if (isMounted) {
              setSubscription(null)
              setIsLoading(false)
            }
            return
          }
          throw new Error(`HTTP ${response.status}`)
        }

        const data = await response.json()
        
        if (isMounted) {
          setSubscription(data.subscription)
          setIsLoading(false)
        }
      } catch (error) {
        console.error('Error fetching subscription:', error)
        if (isMounted) {
          setError(error instanceof Error ? error.message : 'Failed to load subscription')
          setIsLoading(false)
        }
      }
    }

    fetchSubscription()

    return () => {
      isMounted = false
    }
  }, [user, isAuthenticated, authLoading])

  // Calculate subscription status
  const isActive = subscription && 
    ['active', 'trialing'].includes(subscription.status) &&
    (!subscription.current_period_end || new Date(subscription.current_period_end) > new Date())

  const planType = isActive ? 'premium' : 'free'
  
  // For free users, they get 1 attempt per day
  // For premium users, they get unlimited attempts  
  const canAttempt = isActive || planType === 'free'
  const attemptsRemaining = isActive ? Infinity : 1

  const currentPeriodEnd = subscription?.current_period_end 
    ? new Date(subscription.current_period_end)
    : null

  return {
    isActive: !!isActive,
    isLoading,
    subscription,
    error,
    canAttempt,
    attemptsRemaining,
    planType,
    currentPeriodEnd,
  }
}