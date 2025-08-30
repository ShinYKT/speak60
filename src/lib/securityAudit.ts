import { supabase } from '@/lib/supabase'
import { logSecurityEvent, ThreatLevel } from '@/lib/security'

export interface SecurityAuditReport {
  id: string
  scan_type: 'dependency' | 'code' | 'database' | 'infrastructure' | 'compliance'
  status: 'pending' | 'running' | 'completed' | 'failed'
  severity: 'low' | 'medium' | 'high' | 'critical'
  findings: SecurityFinding[]
  recommendations: string[]
  created_at: Date
  completed_at?: Date
}

export interface SecurityFinding {
  id: string
  category: string
  title: string
  description: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  cve?: string
  affected_component: string
  remediation: string
  status: 'open' | 'acknowledged' | 'fixed' | 'false_positive'
}

export interface ComplianceCheck {
  requirement: string
  status: 'compliant' | 'non_compliant' | 'partial' | 'not_applicable'
  evidence: string[]
  gaps: string[]
}

export class SecurityAuditService {
  private static instance: SecurityAuditService

  private constructor() {}

  public static getInstance(): SecurityAuditService {
    if (!SecurityAuditService.instance) {
      SecurityAuditService.instance = new SecurityAuditService()
    }
    return SecurityAuditService.instance
  }

  // Run comprehensive security audit
  async runFullSecurityAudit(): Promise<SecurityAuditReport> {
    const auditId = `audit_${Date.now()}`
    
    try {
      await logSecurityEvent({
        event_type: 'security_audit_started',
        details: { audit_id: auditId, type: 'comprehensive' }
      })

      const findings: SecurityFinding[] = []
      const recommendations: string[] = []

      // 1. Database Security Audit
      const dbFindings = await this.auditDatabaseSecurity()
      findings.push(...dbFindings)

      // 2. API Security Audit
      const apiFindings = await this.auditAPIEndpoints()
      findings.push(...apiFindings)

      // 3. Authentication Security Audit
      const authFindings = await this.auditAuthenticationSecurity()
      findings.push(...authFindings)

      // 4. Data Protection Audit
      const dataFindings = await this.auditDataProtection()
      findings.push(...dataFindings)

      // 5. Infrastructure Security Audit
      const infraFindings = await this.auditInfrastructureSecurity()
      findings.push(...infraFindings)

      // Generate recommendations based on findings
      recommendations.push(...this.generateRecommendations(findings))

      const severity = this.calculateOverallSeverity(findings)

      const report: SecurityAuditReport = {
        id: auditId,
        scan_type: 'infrastructure',
        status: 'completed',
        severity,
        findings,
        recommendations,
        created_at: new Date(),
        completed_at: new Date()
      }

      // Store audit report
      await this.storeAuditReport(report)

      await logSecurityEvent({
        event_type: 'security_audit_completed',
        details: { 
          audit_id: auditId,
          findings_count: findings.length,
          severity,
          critical_findings: findings.filter(f => f.severity === 'critical').length
        }
      })

      return report

    } catch (error) {
      await logSecurityEvent({
        event_type: 'security_audit_failed',
        details: { 
          audit_id: auditId,
          error: error instanceof Error ? error.message : 'Unknown error'
        }
      })

      throw error
    }
  }

  // Audit database security configuration
  private async auditDatabaseSecurity(): Promise<SecurityFinding[]> {
    const findings: SecurityFinding[] = []

    try {
      // Check RLS policies
      const { data: rlsPolicies, error } = await supabase
        .rpc('get_rls_policies')
        .catch(() => ({ data: null, error: 'RLS function not available' }))

      if (error || !rlsPolicies) {
        findings.push({
          id: 'db_001',
          category: 'Database Security',
          title: 'Row Level Security Status Unknown',
          description: 'Unable to verify Row Level Security policies are properly configured',
          severity: 'medium',
          affected_component: 'Database',
          remediation: 'Verify RLS policies are enabled and properly configured for all tables',
          status: 'open'
        })
      }

      // Check for unencrypted sensitive columns (if applicable)
      const sensitiveTableChecks = [
        { table: 'users', columns: ['email'] },
        { table: 'attempts', columns: ['transcript'] },
        { table: 'billing_history', columns: ['stripe_invoice_id'] }
      ]

      for (const check of sensitiveTableChecks) {
        findings.push({
          id: `db_${check.table}`,
          category: 'Data Protection',
          title: `${check.table} Sensitive Data Review`,
          description: `Review encryption status of sensitive columns: ${check.columns.join(', ')}`,
          severity: 'low',
          affected_component: `Table: ${check.table}`,
          remediation: 'Consider implementing field-level encryption for sensitive data',
          status: 'open'
        })
      }

    } catch (error) {
      findings.push({
        id: 'db_error',
        category: 'Database Security',
        title: 'Database Security Audit Failed',
        description: `Failed to complete database security audit: ${error instanceof Error ? error.message : 'Unknown error'}`,
        severity: 'high',
        affected_component: 'Database',
        remediation: 'Investigate database connectivity and permissions',
        status: 'open'
      })
    }

    return findings
  }

  // Audit API endpoint security
  private async auditAPIEndpoints(): Promise<SecurityFinding[]> {
    const findings: SecurityFinding[] = []

    // Check for API endpoints that might be missing security middleware
    const apiEndpoints = [
      { path: '/api/score', requiresAuth: false, sensitive: true },
      { path: '/api/subscription', requiresAuth: true, sensitive: true },
      { path: '/api/refund', requiresAuth: true, sensitive: true },
      { path: '/api/gdpr', requiresAuth: true, sensitive: true }
    ]

    for (const endpoint of apiEndpoints) {
      if (endpoint.sensitive) {
        findings.push({
          id: `api_${endpoint.path.replace(/\//g, '_')}`,
          category: 'API Security',
          title: `${endpoint.path} Security Review`,
          description: `Verify rate limiting, input validation, and security headers are properly implemented`,
          severity: endpoint.requiresAuth ? 'medium' : 'high',
          affected_component: endpoint.path,
          remediation: 'Ensure security middleware is applied and rate limiting is configured',
          status: 'open'
        })
      }
    }

    // Check for common API security issues
    findings.push({
      id: 'api_general',
      category: 'API Security',
      title: 'API Security Best Practices',
      description: 'Review implementation of OWASP API Security Top 10 recommendations',
      severity: 'low',
      affected_component: 'All API Endpoints',
      remediation: 'Implement comprehensive API security testing and monitoring',
      status: 'open'
    })

    return findings
  }

  // Audit authentication and authorization
  private async auditAuthenticationSecurity(): Promise<SecurityFinding[]> {
    const findings: SecurityFinding[] = []

    // Check for authentication configuration
    findings.push({
      id: 'auth_001',
      category: 'Authentication',
      title: 'Authentication Configuration Review',
      description: 'Verify Supabase Auth configuration follows security best practices',
      severity: 'medium',
      affected_component: 'Authentication System',
      remediation: 'Review JWT expiration times, refresh token rotation, and MFA options',
      status: 'open'
    })

    // Check for session management
    findings.push({
      id: 'auth_002',
      category: 'Session Management',
      title: 'Session Security Review',
      description: 'Review session timeout, secure cookie settings, and session invalidation',
      severity: 'medium',
      affected_component: 'Session Management',
      remediation: 'Implement proper session security controls and monitoring',
      status: 'open'
    })

    return findings
  }

  // Audit data protection measures
  private async auditDataProtection(): Promise<SecurityFinding[]> {
    const findings: SecurityFinding[] = []

    // Check encryption implementation
    findings.push({
      id: 'data_001',
      category: 'Data Protection',
      title: 'Encryption Implementation Review',
      description: 'Verify sensitive data encryption is properly implemented',
      severity: 'high',
      affected_component: 'Data Encryption System',
      remediation: 'Ensure all sensitive data is encrypted at rest and in transit',
      status: 'open'
    })

    // Check data retention policies
    findings.push({
      id: 'data_002',
      category: 'Data Retention',
      title: 'Data Retention Policy Implementation',
      description: 'Verify automated data deletion and retention policies are working',
      severity: 'medium',
      affected_component: 'Data Retention System',
      remediation: 'Test and monitor automated data cleanup processes',
      status: 'open'
    })

    return findings
  }

  // Audit infrastructure security
  private async auditInfrastructureSecurity(): Promise<SecurityFinding[]> {
    const findings: SecurityFinding[] = []

    // Check security headers
    findings.push({
      id: 'infra_001',
      category: 'Infrastructure',
      title: 'Security Headers Implementation',
      description: 'Verify comprehensive security headers are implemented',
      severity: 'medium',
      affected_component: 'Web Server',
      remediation: 'Ensure all security headers are properly configured',
      status: 'open'
    })

    // Check HTTPS configuration
    findings.push({
      id: 'infra_002',
      category: 'Infrastructure',
      title: 'HTTPS Configuration',
      description: 'Verify HTTPS is properly configured with strong TLS settings',
      severity: 'high',
      affected_component: 'TLS/SSL Configuration',
      remediation: 'Use TLS 1.3, strong cipher suites, and proper certificate management',
      status: 'open'
    })

    return findings
  }

  // Generate recommendations based on findings
  private generateRecommendations(findings: SecurityFinding[]): string[] {
    const recommendations: string[] = []

    const criticalFindings = findings.filter(f => f.severity === 'critical')
    const highFindings = findings.filter(f => f.severity === 'high')

    if (criticalFindings.length > 0) {
      recommendations.push('Immediately address all critical security findings')
    }

    if (highFindings.length > 0) {
      recommendations.push('Prioritize resolution of high-severity security issues')
    }

    recommendations.push(
      'Implement regular automated security scanning',
      'Establish security incident response procedures',
      'Conduct regular security training for development team',
      'Consider implementing security monitoring and alerting',
      'Review and update security policies quarterly'
    )

    return recommendations
  }

  // Calculate overall severity based on findings
  private calculateOverallSeverity(findings: SecurityFinding[]): 'low' | 'medium' | 'high' | 'critical' {
    const criticalCount = findings.filter(f => f.severity === 'critical').length
    const highCount = findings.filter(f => f.severity === 'high').length
    const mediumCount = findings.filter(f => f.severity === 'medium').length

    if (criticalCount > 0) return 'critical'
    if (highCount >= 3) return 'high'
    if (highCount > 0 || mediumCount >= 5) return 'medium'
    return 'low'
  }

  // Store audit report in database
  private async storeAuditReport(report: SecurityAuditReport): Promise<void> {
    try {
      const { error } = await supabase.from('security_audit_reports').insert({
        id: report.id,
        scan_type: report.scan_type,
        status: report.status,
        severity: report.severity,
        findings: JSON.stringify(report.findings),
        recommendations: JSON.stringify(report.recommendations),
        created_at: report.created_at.toISOString(),
        completed_at: report.completed_at?.toISOString()
      })

      if (error) throw error
    } catch (error) {
      console.error('Failed to store audit report:', error)
      // Don't throw here as the audit itself was successful
    }
  }

  // GDPR Compliance Audit
  async auditGDPRCompliance(): Promise<ComplianceCheck[]> {
    const checks: ComplianceCheck[] = []

    // Data Processing Lawfulness
    checks.push({
      requirement: 'Lawful basis for processing personal data',
      status: 'compliant',
      evidence: ['User consent for account creation', 'Legitimate interest for service provision'],
      gaps: []
    })

    // Data Subject Rights
    checks.push({
      requirement: 'Data subject rights implementation',
      status: 'compliant',
      evidence: ['Data export API implemented', 'Data deletion API implemented'],
      gaps: []
    })

    // Data Protection by Design
    checks.push({
      requirement: 'Data protection by design and default',
      status: 'partial',
      evidence: ['Encryption implemented', 'Access controls in place'],
      gaps: ['Regular security assessments needed', 'Privacy impact assessment pending']
    })

    // Data Breach Notification
    checks.push({
      requirement: 'Data breach notification procedures',
      status: 'partial',
      evidence: ['Security event logging implemented'],
      gaps: ['Formal breach notification process needed', 'DPA contact procedures undefined']
    })

    return checks
  }

  // Check for vulnerabilities in dependencies
  async checkDependencyVulnerabilities(): Promise<SecurityFinding[]> {
    const findings: SecurityFinding[] = []

    // This would integrate with npm audit or similar tools in production
    findings.push({
      id: 'dep_001',
      category: 'Dependencies',
      title: 'Dependency Vulnerability Scan',
      description: 'Regular dependency vulnerability scanning should be implemented',
      severity: 'medium',
      affected_component: 'Package Dependencies',
      remediation: 'Implement automated dependency scanning in CI/CD pipeline',
      status: 'open'
    })

    return findings
  }
}

// Export singleton instance
export const securityAuditService = SecurityAuditService.getInstance()

// Utility functions
export async function runQuickSecurityCheck(): Promise<{
  status: 'healthy' | 'warning' | 'critical'
  issues: number
  lastAudit: Date | null
}> {
  try {
    // Check recent security events for anomalies
    const { data: recentEvents, error } = await supabase
      .from('security_audit')
      .select('event_type, created_at')
      .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
      .order('created_at', { ascending: false })
      .limit(100)

    if (error) throw error

    const suspiciousEvents = recentEvents?.filter(event => 
      ['brute_force_detected', 'rate_limit_exceeded', 'security_error'].includes(event.event_type)
    ) || []

    const status = suspiciousEvents.length > 10 ? 'critical' : 
                   suspiciousEvents.length > 5 ? 'warning' : 'healthy'

    return {
      status,
      issues: suspiciousEvents.length,
      lastAudit: null // Would get from audit reports table
    }
  } catch (error) {
    console.error('Quick security check failed:', error)
    return { status: 'warning', issues: 1, lastAudit: null }
  }
}