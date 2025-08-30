import { supabase } from '@/lib/supabase'
import { logSecurityEvent, ThreatLevel } from '@/lib/security'

export interface SecurityAlert {
  id: string
  alert_type: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  title: string
  description: string
  affected_users?: string[]
  indicators: SecurityIndicator[]
  status: 'active' | 'acknowledged' | 'resolved' | 'false_positive'
  created_at: Date
  resolved_at?: Date
}

export interface SecurityIndicator {
  type: string
  value: string
  confidence: number
  source: string
}

export interface MonitoringRule {
  id: string
  name: string
  condition: string
  threshold: number
  time_window: number // minutes
  severity: 'low' | 'medium' | 'high' | 'critical'
  enabled: boolean
}

export class SecurityMonitoringService {
  private static instance: SecurityMonitoringService
  private monitoringRules: MonitoringRule[] = []
  private alertHandlers: ((alert: SecurityAlert) => void)[] = []

  private constructor() {
    this.initializeDefaultRules()
  }

  public static getInstance(): SecurityMonitoringService {
    if (!SecurityMonitoringService.instance) {
      SecurityMonitoringService.instance = new SecurityMonitoringService()
    }
    return SecurityMonitoringService.instance
  }

  private initializeDefaultRules(): void {
    this.monitoringRules = [
      {
        id: 'brute_force_detection',
        name: 'Brute Force Attack Detection',
        condition: 'failed_login_attempts > threshold',
        threshold: 5,
        time_window: 60,
        severity: 'high',
        enabled: true
      },
      {
        id: 'rate_limit_abuse',
        name: 'API Rate Limit Abuse',
        condition: 'rate_limit_exceeded > threshold',
        threshold: 10,
        time_window: 60,
        severity: 'medium',
        enabled: true
      },
      {
        id: 'suspicious_activity_spike',
        name: 'Suspicious Activity Spike',
        condition: 'suspicious_events > threshold',
        threshold: 20,
        time_window: 30,
        severity: 'high',
        enabled: true
      },
      {
        id: 'data_breach_attempt',
        name: 'Potential Data Breach',
        condition: 'unauthorized_data_access > threshold',
        threshold: 1,
        time_window: 5,
        severity: 'critical',
        enabled: true
      },
      {
        id: 'gdpr_violation',
        name: 'GDPR Compliance Violation',
        condition: 'gdpr_violation_events > threshold',
        threshold: 1,
        time_window: 60,
        severity: 'high',
        enabled: true
      },
      {
        id: 'system_anomaly',
        name: 'System Anomaly Detection',
        condition: 'error_rate > threshold',
        threshold: 50,
        time_window: 15,
        severity: 'medium',
        enabled: true
      }
    ]
  }

  // Register alert handler
  onAlert(handler: (alert: SecurityAlert) => void): void {
    this.alertHandlers.push(handler)
  }

  // Trigger an alert
  private async triggerAlert(alert: SecurityAlert): Promise<void> {
    try {
      // Store alert in database
      await supabase.from('security_alerts').insert({
        id: alert.id,
        alert_type: alert.alert_type,
        severity: alert.severity,
        title: alert.title,
        description: alert.description,
        affected_users: alert.affected_users,
        indicators: JSON.stringify(alert.indicators),
        status: alert.status,
        created_at: alert.created_at.toISOString()
      })

      // Log security event
      await logSecurityEvent({
        event_type: 'security_alert_triggered',
        details: {
          alert_id: alert.id,
          alert_type: alert.alert_type,
          severity: alert.severity,
          affected_users_count: alert.affected_users?.length || 0
        }
      })

      // Notify handlers
      this.alertHandlers.forEach(handler => {
        try {
          handler(alert)
        } catch (error) {
          console.error('Alert handler failed:', error)
        }
      })

    } catch (error) {
      console.error('Failed to trigger security alert:', error)
    }
  }

  // Monitor for brute force attacks
  async checkBruteForceAttacks(): Promise<void> {
    const rule = this.monitoringRules.find(r => r.id === 'brute_force_detection')
    if (!rule || !rule.enabled) return

    try {
      const timeWindow = new Date(Date.now() - rule.time_window * 60 * 1000)
      
      const { data: failedLogins, error } = await supabase
        .from('security_audit')
        .select('ip_address, user_id, details')
        .eq('event_type', 'failed_login')
        .gte('created_at', timeWindow.toISOString())

      if (error) throw error

      // Group by IP address
      const ipGroups = new Map<string, any[]>()
      failedLogins?.forEach(login => {
        if (!login.ip_address) return
        if (!ipGroups.has(login.ip_address)) {
          ipGroups.set(login.ip_address, [])
        }
        ipGroups.get(login.ip_address)!.push(login)
      })

      // Check for IPs exceeding threshold
      for (const [ip, attempts] of ipGroups) {
        if (attempts.length >= rule.threshold) {
          const alert: SecurityAlert = {
            id: `brute_force_${Date.now()}_${ip.replace(/\./g, '_')}`,
            alert_type: 'brute_force_attack',
            severity: rule.severity as any,
            title: 'Brute Force Attack Detected',
            description: `${attempts.length} failed login attempts detected from IP ${ip} in the last ${rule.time_window} minutes`,
            affected_users: attempts.filter(a => a.user_id).map(a => a.user_id),
            indicators: [
              {
                type: 'ip_address',
                value: ip,
                confidence: 0.9,
                source: 'security_audit_log'
              },
              {
                type: 'failed_attempts',
                value: attempts.length.toString(),
                confidence: 1.0,
                source: 'security_audit_log'
              }
            ],
            status: 'active',
            created_at: new Date()
          }

          await this.triggerAlert(alert)
        }
      }

    } catch (error) {
      console.error('Brute force monitoring failed:', error)
    }
  }

  // Monitor for rate limit abuse
  async checkRateLimitAbuse(): Promise<void> {
    const rule = this.monitoringRules.find(r => r.id === 'rate_limit_abuse')
    if (!rule || !rule.enabled) return

    try {
      const timeWindow = new Date(Date.now() - rule.time_window * 60 * 1000)
      
      const { data: rateLimitEvents, error } = await supabase
        .from('security_audit')
        .select('ip_address, user_id, details')
        .eq('event_type', 'rate_limit_exceeded')
        .gte('created_at', timeWindow.toISOString())

      if (error) throw error

      // Group by user/IP
      const violatorGroups = new Map<string, any[]>()
      rateLimitEvents?.forEach(event => {
        const key = event.user_id || event.ip_address || 'unknown'
        if (!violatorGroups.has(key)) {
          violatorGroups.set(key, [])
        }
        violatorGroups.get(key)!.push(event)
      })

      // Check for excessive violations
      for (const [identifier, violations] of violatorGroups) {
        if (violations.length >= rule.threshold) {
          const alert: SecurityAlert = {
            id: `rate_limit_abuse_${Date.now()}_${identifier.replace(/[^a-zA-Z0-9]/g, '_')}`,
            alert_type: 'rate_limit_abuse',
            severity: rule.severity as any,
            title: 'Rate Limit Abuse Detected',
            description: `${violations.length} rate limit violations detected from ${identifier} in the last ${rule.time_window} minutes`,
            affected_users: violations.filter(v => v.user_id).map(v => v.user_id),
            indicators: [
              {
                type: 'identifier',
                value: identifier,
                confidence: 0.8,
                source: 'rate_limit_logs'
              },
              {
                type: 'violation_count',
                value: violations.length.toString(),
                confidence: 1.0,
                source: 'rate_limit_logs'
              }
            ],
            status: 'active',
            created_at: new Date()
          }

          await this.triggerAlert(alert)
        }
      }

    } catch (error) {
      console.error('Rate limit abuse monitoring failed:', error)
    }
  }

  // Monitor for data access anomalies
  async checkDataAccessAnomalies(): Promise<void> {
    const rule = this.monitoringRules.find(r => r.id === 'data_breach_attempt')
    if (!rule || !rule.enabled) return

    try {
      const timeWindow = new Date(Date.now() - rule.time_window * 60 * 1000)
      
      const { data: accessEvents, error } = await supabase
        .from('security_audit')
        .select('user_id, ip_address, details, event_type')
        .in('event_type', [
          'unauthorized_access_attempt',
          'privilege_escalation_attempt',
          'suspicious_data_access'
        ])
        .gte('created_at', timeWindow.toISOString())

      if (error) throw error

      if (accessEvents && accessEvents.length > 0) {
        const alert: SecurityAlert = {
          id: `data_breach_${Date.now()}`,
          alert_type: 'potential_data_breach',
          severity: 'critical',
          title: 'Potential Data Breach Detected',
          description: `${accessEvents.length} suspicious data access events detected in the last ${rule.time_window} minutes`,
          affected_users: [...new Set(accessEvents.filter(e => e.user_id).map(e => e.user_id))],
          indicators: accessEvents.map(event => ({
            type: 'security_event',
            value: event.event_type,
            confidence: 0.9,
            source: 'security_audit_log'
          })),
          status: 'active',
          created_at: new Date()
        }

        await this.triggerAlert(alert)
      }

    } catch (error) {
      console.error('Data access anomaly monitoring failed:', error)
    }
  }

  // Monitor system health and errors
  async checkSystemHealth(): Promise<void> {
    const rule = this.monitoringRules.find(r => r.id === 'system_anomaly')
    if (!rule || !rule.enabled) return

    try {
      const timeWindow = new Date(Date.now() - rule.time_window * 60 * 1000)
      
      const { data: errorEvents, error } = await supabase
        .from('security_audit')
        .select('event_type, details')
        .in('event_type', ['api_error', 'security_error', 'scoring_error'])
        .gte('created_at', timeWindow.toISOString())

      if (error) throw error

      if (errorEvents && errorEvents.length >= rule.threshold) {
        const alert: SecurityAlert = {
          id: `system_anomaly_${Date.now()}`,
          alert_type: 'system_anomaly',
          severity: rule.severity as any,
          title: 'System Anomaly Detected',
          description: `High error rate detected: ${errorEvents.length} errors in the last ${rule.time_window} minutes`,
          indicators: [
            {
              type: 'error_rate',
              value: errorEvents.length.toString(),
              confidence: 1.0,
              source: 'system_logs'
            }
          ],
          status: 'active',
          created_at: new Date()
        }

        await this.triggerAlert(alert)
      }

    } catch (error) {
      console.error('System health monitoring failed:', error)
    }
  }

  // Run all monitoring checks
  async runMonitoringChecks(): Promise<void> {
    await Promise.all([
      this.checkBruteForceAttacks(),
      this.checkRateLimitAbuse(),
      this.checkDataAccessAnomalies(),
      this.checkSystemHealth()
    ])
  }

  // Start continuous monitoring
  startMonitoring(): void {
    // Run checks every 5 minutes
    setInterval(() => {
      this.runMonitoringChecks().catch(error => {
        console.error('Monitoring check failed:', error)
      })
    }, 5 * 60 * 1000)

    console.log('Security monitoring started')
  }

  // Get active alerts
  async getActiveAlerts(): Promise<SecurityAlert[]> {
    try {
      const { data: alerts, error } = await supabase
        .from('security_alerts')
        .select('*')
        .eq('status', 'active')
        .order('created_at', { ascending: false })

      if (error) throw error

      return alerts?.map(alert => ({
        ...alert,
        created_at: new Date(alert.created_at),
        indicators: JSON.parse(alert.indicators || '[]'),
        resolved_at: alert.resolved_at ? new Date(alert.resolved_at) : undefined
      })) || []

    } catch (error) {
      console.error('Failed to get active alerts:', error)
      return []
    }
  }

  // Resolve an alert
  async resolveAlert(alertId: string, resolution: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('security_alerts')
        .update({
          status: 'resolved',
          resolved_at: new Date().toISOString()
        })
        .eq('id', alertId)

      if (error) throw error

      await logSecurityEvent({
        event_type: 'security_alert_resolved',
        details: {
          alert_id: alertId,
          resolution
        }
      })

    } catch (error) {
      console.error('Failed to resolve alert:', error)
      throw error
    }
  }
}

// Export singleton instance
export const securityMonitoringService = SecurityMonitoringService.getInstance()

// Email notification service (mock implementation)
export class AlertNotificationService {
  static async sendEmail(
    to: string,
    subject: string,
    body: string
  ): Promise<void> {
    // Mock email service - in production, integrate with SendGrid, SES, etc.
    console.log('EMAIL NOTIFICATION:', {
      to,
      subject,
      body,
      timestamp: new Date().toISOString()
    })

    // Log the notification attempt
    await logSecurityEvent({
      event_type: 'security_notification_sent',
      details: {
        notification_type: 'email',
        recipient: to,
        subject
      }
    })
  }

  static async sendSecurityAlert(alert: SecurityAlert): Promise<void> {
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@speak60.app'
    
    const subject = `Security Alert: ${alert.title}`
    const body = `
Security Alert Details:

Alert ID: ${alert.id}
Type: ${alert.alert_type}
Severity: ${alert.severity.toUpperCase()}
Title: ${alert.title}
Description: ${alert.description}

Affected Users: ${alert.affected_users?.length || 0}

Indicators:
${alert.indicators.map(i => `- ${i.type}: ${i.value} (confidence: ${i.confidence})`).join('\n')}

Time: ${alert.created_at.toISOString()}

Please investigate immediately.
`

    await this.sendEmail(adminEmail, subject, body)
  }
}

// Setup default alert handler
securityMonitoringService.onAlert(async (alert) => {
  try {
    await AlertNotificationService.sendSecurityAlert(alert)
  } catch (error) {
    console.error('Failed to send security alert notification:', error)
  }
})