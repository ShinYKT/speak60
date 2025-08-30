import { useState, useEffect, useCallback } from 'react'
import { 
  getAnonymousUser, 
  canMakeFreeAttempt, 
  recordAnonymousAttempt,
  getAnonymousUserSummary
} from '@/lib/anonymousUser'

interface UseAnonymousUserReturn {
  isLoading: boolean
  anonymousId: string | null
  fingerprint: string | null
  canAttempt: boolean
  attemptCount: number
  lastAttemptDate?: string
  checkServerAttemptLimit: () => Promise<boolean>
  recordAttempt: () => Promise<boolean>
  refresh: () => Promise<void>
}

export function useAnonymousUser(): UseAnonymousUserReturn {
  const [isLoading, setIsLoading] = useState(true)
  const [anonymousId, setAnonymousId] = useState<string | null>(null)
  const [fingerprint, setFingerprint] = useState<string | null>(null)
  const [canAttempt, setCanAttempt] = useState(false)
  const [attemptCount, setAttemptCount] = useState(0)
  const [lastAttemptDate, setLastAttemptDate] = useState<string | undefined>()
  
  const loadUserData = useCallback(async () => {
    try {
      setIsLoading(true)
      const summary = await getAnonymousUserSummary()
      
      setAnonymousId(summary.anonymousId)
      setFingerprint(summary.fingerprint)
      setCanAttempt(summary.canAttempt)
      setAttemptCount(summary.attemptCount)
      setLastAttemptDate(summary.lastAttemptDate)
      
    } catch (error) {
      console.error('Error loading anonymous user data:', error)
    } finally {
      setIsLoading(false)
    }
  }, [])
  
  // Check attempt limit with server validation
  const checkServerAttemptLimit = useCallback(async (): Promise<boolean> => {
    if (!anonymousId || !fingerprint) {
      return false
    }
    
    try {
      const response = await fetch('/api/attempt/check', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          anonymousId,
          fingerprint
        })
      })
      
      if (!response.ok) {
        throw new Error('Server validation failed')
      }
      
      const data = await response.json()
      return data.canAttempt === true
      
    } catch (error) {
      console.error('Error checking server attempt limit:', error)
      // Fallback to local check
      return canAttempt
    }
  }, [anonymousId, fingerprint, canAttempt])
  
  // Record an attempt (both locally and on server if needed)
  const recordAttempt = useCallback(async (): Promise<boolean> => {
    try {
      // Record locally first
      const localSuccess = await recordAnonymousAttempt()
      
      if (localSuccess) {
        // Refresh user data to reflect the attempt
        await loadUserData()
        return true
      }
      
      return false
      
    } catch (error) {
      console.error('Error recording attempt:', error)
      return false
    }
  }, [loadUserData])
  
  // Refresh user data
  const refresh = useCallback(async () => {
    await loadUserData()
  }, [loadUserData])
  
  // Load user data on mount
  useEffect(() => {
    loadUserData()
  }, [loadUserData])
  
  return {
    isLoading,
    anonymousId,
    fingerprint,
    canAttempt,
    attemptCount,
    lastAttemptDate,
    checkServerAttemptLimit,
    recordAttempt,
    refresh
  }
}