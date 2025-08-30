import { useState, useEffect } from 'react'
import { useAuth } from './useAuth'

interface BillingRecord {
  id: string
  stripeInvoiceId: string
  amount: {
    cents: number
    formatted: string
  }
  status: 'pending' | 'paid' | 'failed' | 'refunded' | 'void'
  billingDate: string
  period: {
    start: string | null
    end: string | null
  }
  description: string | null
  paymentMethod: {
    type: string
    brand: string | null
    last4: string | null
  } | null
  invoice: {
    number: string | null
    pdfUrl: string | null
  }
  createdAt: string
}

interface SubscriptionDetails {
  id: string
  status: string
  currentPeriod: {
    start: string
    end: string
  }
  cancellation: {
    cancelAtPeriodEnd: boolean
    canceledAt: string | null
    reason: string | null
  }
  billing: {
    daysRemaining: number | null
    nextBillingDate: string | null
    totalPaidAmount: {
      cents: number
      formatted: string
    }
  }
  statistics: {
    successfulPayments: number
    failedPayments: number
  }
  plan: {
    name: string
    price: {
      cents: number
      formatted: string
      interval: string
    }
  }
  statusInfo: {
    label: string
    color: string
    description: string
  }
}

export function useSubscriptionManagement() {
  const { user, getToken } = useAuth()
  const [subscriptionDetails, setSubscriptionDetails] = useState<SubscriptionDetails | null>(null)
  const [billingHistory, setBillingHistory] = useState<BillingRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Load subscription details when user is available
  useEffect(() => {
    if (user) {
      loadSubscriptionDetails()
      loadBillingHistory()
    }
  }, [user])

  const loadSubscriptionDetails = async () => {
    if (!user) return
    
    try {
      setLoading(true)
      const token = await getToken()
      
      const response = await fetch('/api/subscription/details', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })
      
      const data = await response.json()
      
      if (data.success) {
        setSubscriptionDetails(data.subscription)
      } else {
        throw new Error(data.error || 'Failed to load subscription details')
      }
    } catch (err) {
      console.error('Failed to load subscription details:', err)
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }

  const loadBillingHistory = async (limit: number = 12) => {
    if (!user) return
    
    try {
      const token = await getToken()
      
      const response = await fetch(`/api/billing/history?limit=${limit}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })
      
      const data = await response.json()
      
      if (data.success) {
        setBillingHistory(data.billingHistory)
      } else {
        throw new Error(data.error || 'Failed to load billing history')
      }
    } catch (err) {
      console.error('Failed to load billing history:', err)
      setError(err instanceof Error ? err.message : 'Unknown error')
    }
  }

  const cancelSubscription = async (params: {
    cancelImmediately?: boolean
    cancellationReason?: string
  }) => {
    if (!user || !subscriptionDetails) throw new Error('No subscription found')
    
    try {
      setLoading(true)
      setError(null)
      
      const token = await getToken()
      
      const response = await fetch('/api/subscription/cancel', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          subscriptionId: subscriptionDetails.id,
          cancelImmediately: params.cancelImmediately || false,
          cancellationReason: params.cancellationReason
        })
      })
      
      const data = await response.json()
      
      if (data.success) {
        // Reload subscription details to reflect changes
        await loadSubscriptionDetails()
        return data
      } else {
        throw new Error(data.error || 'Failed to cancel subscription')
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error'
      setError(errorMessage)
      throw err
    } finally {
      setLoading(false)
    }
  }

  const reactivateSubscription = async () => {
    if (!user || !subscriptionDetails) throw new Error('No subscription found')
    
    try {
      setLoading(true)
      setError(null)
      
      const token = await getToken()
      
      const response = await fetch('/api/subscription/cancel', {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          subscriptionId: subscriptionDetails.id
        })
      })
      
      const data = await response.json()
      
      if (data.success) {
        // Reload subscription details to reflect changes
        await loadSubscriptionDetails()
        return data
      } else {
        throw new Error(data.error || 'Failed to reactivate subscription')
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error'
      setError(errorMessage)
      throw err
    } finally {
      setLoading(false)
    }
  }

  const canCancelImmediately = () => {
    return subscriptionDetails?.status === 'active' && 
           !subscriptionDetails?.cancellation.cancelAtPeriodEnd
  }

  const canReactivate = () => {
    return subscriptionDetails?.cancellation.cancelAtPeriodEnd && 
           subscriptionDetails?.billing.daysRemaining && 
           subscriptionDetails.billing.daysRemaining > 0
  }

  const getStatusColor = (status: string) => {
    const colors: { [key: string]: string } = {
      green: 'text-green-700 bg-green-100 border-green-200',
      yellow: 'text-yellow-700 bg-yellow-100 border-yellow-200', 
      orange: 'text-orange-700 bg-orange-100 border-orange-200',
      red: 'text-red-700 bg-red-100 border-red-200',
      gray: 'text-gray-700 bg-gray-100 border-gray-200'
    }
    return colors[status] || colors.gray
  }

  return {
    subscriptionDetails,
    billingHistory,
    loading,
    error,
    loadSubscriptionDetails,
    loadBillingHistory,
    cancelSubscription,
    reactivateSubscription,
    canCancelImmediately,
    canReactivate,
    getStatusColor,
    clearError: () => setError(null)
  }
}