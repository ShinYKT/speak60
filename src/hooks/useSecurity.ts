import { useState, useCallback, useEffect } from 'react'

export interface SecurityAuditLog {
  id: string
  event_type: string
  ip_address: string
  user_agent: string
  details: Record<string, any>
  created_at: string
}

export interface UserDataExport {
  user_data: Record<string, any>
  export_date: string
  format: string
}

export interface SecurityStats {
  total_events: number
  recent_logins: number
  failed_attempts: number
  threat_level: 'low' | 'medium' | 'high' | 'critical'
}

export function useSecurity() {
  const [auditLogs, setAuditLogs] = useState<SecurityAuditLog[]>([])
  const [securityStats, setSecurityStats] = useState<SecurityStats | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Fetch security audit logs
  const fetchAuditLogs = useCallback(async (
    eventType?: string,
    limit: number = 50,
    offset: number = 0
  ) => {
    setIsLoading(true)
    setError(null)

    try {
      const params = new URLSearchParams({
        limit: limit.toString(),
        offset: offset.toString()
      })
      
      if (eventType) {
        params.append('event_type', eventType)
      }

      const response = await fetch(`/api/security/audit?${params}`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch audit logs')
      }

      setAuditLogs(data.audit_logs || [])
      setSecurityStats({
        total_events: data.audit_logs?.length || 0,
        recent_logins: data.audit_logs?.filter((log: SecurityAuditLog) => 
          log.event_type === 'api_access' && 
          new Date(log.created_at) > new Date(Date.now() - 24 * 60 * 60 * 1000)
        ).length || 0,
        failed_attempts: data.audit_logs?.filter((log: SecurityAuditLog) => 
          log.event_type === 'failed_login'
        ).length || 0,
        threat_level: data.threat_level || 'low'
      })

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch audit logs')
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Log a security event
  const logSecurityEvent = useCallback(async (eventType: string, details?: Record<string, any>) => {
    try {
      const response = await fetch('/api/security/audit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          event_type: eventType,
          details
        })
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to log security event')
      }

      return true
    } catch (err) {
      console.error('Failed to log security event:', err)
      return false
    }
  }, [])

  // Export user data (GDPR)
  const exportUserData = useCallback(async (): Promise<UserDataExport | null> => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/gdpr/export', {
        method: 'POST'
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to export user data')
      }

      // Log the export event
      await logSecurityEvent('user_data_export_requested', {
        export_format: data.format
      })

      return data as UserDataExport
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export user data')
      return null
    } finally {
      setIsLoading(false)
    }
  }, [logSecurityEvent])

  // Delete user data (GDPR)
  const deleteUserData = useCallback(async (confirmationCode: string, reason?: string) => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/gdpr/delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          confirmation_code: confirmationCode,
          reason
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to delete user data')
      }

      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete user data')
      return null
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Monitor suspicious activity
  const checkThreatLevel = useCallback(async () => {
    try {
      const response = await fetch('/api/security/audit?limit=10')
      const data = await response.json()

      if (response.ok && data.threat_level) {
        setSecurityStats(prev => prev ? { ...prev, threat_level: data.threat_level } : null)
        
        if (data.threat_level !== 'low') {
          await logSecurityEvent('threat_level_elevated', {
            threat_level: data.threat_level
          })
        }
      }
    } catch (err) {
      console.error('Failed to check threat level:', err)
    }
  }, [logSecurityEvent])

  // Auto-refresh security stats
  useEffect(() => {
    const interval = setInterval(() => {
      checkThreatLevel()
    }, 5 * 60 * 1000) // Check every 5 minutes

    return () => clearInterval(interval)
  }, [checkThreatLevel])

  return {
    auditLogs,
    securityStats,
    isLoading,
    error,
    fetchAuditLogs,
    logSecurityEvent,
    exportUserData,
    deleteUserData,
    checkThreatLevel
  }
}

// Browser security utilities
export function useDeviceFingerprint() {
  const [fingerprint, setFingerprint] = useState<string>('')

  useEffect(() => {
    const generateFingerprint = () => {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.textBaseline = 'top'
        ctx.font = '14px Arial'
        ctx.fillText('Device fingerprint', 2, 2)
      }

      const components = [
        navigator.userAgent,
        navigator.language,
        screen.width + 'x' + screen.height,
        screen.colorDepth,
        new Date().getTimezoneOffset(),
        canvas.toDataURL(),
        navigator.hardwareConcurrency || 'unknown',
        navigator.deviceMemory || 'unknown'
      ]

      // Simple hash of components
      let hash = 0
      const str = components.join('|')
      for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i)
        hash = ((hash << 5) - hash) + char
        hash = hash & hash // Convert to 32-bit integer
      }

      setFingerprint(Math.abs(hash).toString(36))
    }

    generateFingerprint()
  }, [])

  return fingerprint
}

// Detect if user is using VPN or proxy
export function useNetworkSecurity() {
  const [isSecureConnection, setIsSecureConnection] = useState(false)
  const [connectionDetails, setConnectionDetails] = useState<{
    isVPN: boolean | null
    isProxy: boolean | null
    country: string | null
  }>({
    isVPN: null,
    isProxy: null,
    country: null
  })

  useEffect(() => {
    setIsSecureConnection(window.location.protocol === 'https:')

    // Basic VPN/proxy detection (in production, use a service like IPInfo)
    const checkNetwork = async () => {
      try {
        // This is a basic implementation
        // In production, integrate with services like IPInfo, MaxMind, etc.
        setConnectionDetails({
          isVPN: false, // Would detect via IP reputation services
          isProxy: false, // Would detect via proxy detection services  
          country: 'Unknown' // Would get from geolocation services
        })
      } catch (err) {
        console.error('Network security check failed:', err)
      }
    }

    checkNetwork()
  }, [])

  return {
    isSecureConnection,
    connectionDetails
  }
}