import { useState, useEffect } from 'react'
import { useAuth } from './useAuth'

interface RefundReason {
  code: string
  text: string
  sortOrder: number
}

interface RefundRequest {
  id: string
  subscriptionId: string
  reason: string
  reasonDetails?: string
  amountCents: number
  status: 'pending' | 'approved' | 'processed' | 'failed' | 'cancelled'
  requestedAt: string
  processedAt?: string
  daysSinceSubscription?: number
  stripeRefundId?: string
  failureReason?: string
}

export function useRefund() {
  const { user, getToken } = useAuth()
  const [refundRequests, setRefundRequests] = useState<RefundRequest[]>([])
  const [refundReasons, setRefundReasons] = useState<RefundReason[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Load refund reasons on mount
  useEffect(() => {
    loadRefundReasons()
  }, [])

  // Load user's refund requests when user is available
  useEffect(() => {
    if (user) {
      loadRefundRequests()
    }
  }, [user])

  const loadRefundReasons = async () => {
    try {
      const response = await fetch('/api/refund/reasons')
      const data = await response.json()
      
      if (data.success) {
        setRefundReasons(data.reasons)
      } else {
        throw new Error(data.error || 'Failed to load refund reasons')
      }
    } catch (err) {
      console.error('Failed to load refund reasons:', err)
      setError(err instanceof Error ? err.message : 'Unknown error')
    }
  }

  const loadRefundRequests = async () => {
    if (!user) return
    
    try {
      setLoading(true)
      const token = await getToken()
      
      const response = await fetch('/api/refund/request', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })
      
      const data = await response.json()
      
      if (data.success) {
        setRefundRequests(data.refundRequests)
      } else {
        throw new Error(data.error || 'Failed to load refund requests')
      }
    } catch (err) {
      console.error('Failed to load refund requests:', err)
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }

  const createRefundRequest = async (params: {
    subscriptionId: string
    reason: string
    reasonDetails?: string
  }) => {
    if (!user) throw new Error('User not authenticated')
    
    try {
      setLoading(true)
      setError(null)
      
      const token = await getToken()
      
      const response = await fetch('/api/refund/request', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(params)
      })
      
      const data = await response.json()
      
      if (data.success) {
        // Reload refund requests to show the new one
        await loadRefundRequests()
        return data.refundRequest
      } else {
        throw new Error(data.error || 'Failed to create refund request')
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error'
      setError(errorMessage)
      throw err
    } finally {
      setLoading(false)
    }
  }

  const processRefundRequest = async (refundRequestId: string) => {
    try {
      setLoading(true)
      setError(null)
      
      const response = await fetch('/api/refund/process', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ refundRequestId })
      })
      
      const data = await response.json()
      
      if (data.success) {
        // Reload refund requests to show updated status
        await loadRefundRequests()
        return data
      } else {
        throw new Error(data.error || 'Failed to process refund')
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error'
      setError(errorMessage)
      throw err
    } finally {
      setLoading(false)
    }
  }

  const getRefundStatus = async (refundRequestId: string) => {
    try {
      const response = await fetch(`/api/refund/process?id=${refundRequestId}`)
      const data = await response.json()
      
      if (data.success) {
        return data.refundRequest
      } else {
        throw new Error(data.error || 'Failed to get refund status')
      }
    } catch (err) {
      console.error('Failed to get refund status:', err)
      throw err
    }
  }

  const hasActiveRefundRequest = () => {
    return refundRequests.some(req => 
      req.status === 'pending' || 
      req.status === 'approved'
    )
  }

  const hasProcessedRefund = () => {
    return refundRequests.some(req => req.status === 'processed')
  }

  return {
    refundRequests,
    refundReasons,
    loading,
    error,
    createRefundRequest,
    processRefundRequest,
    getRefundStatus,
    loadRefundRequests,
    hasActiveRefundRequest,
    hasProcessedRefund,
    clearError: () => setError(null)
  }
}