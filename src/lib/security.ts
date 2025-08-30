import { supabase } from '@/lib/supabase'
import { headers } from 'next/headers'
import { NextRequest } from 'next/server'

export interface SecurityEvent {
  event_type: string
  user_id?: string
  ip_address?: string
  user_agent?: string
  details?: Record<string, any>
}

export enum ThreatLevel {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

export interface RateLimitConfig {
  requests: number
  window: number // minutes
  burst?: number
}

// Security audit logging
export async function logSecurityEvent(event: SecurityEvent): Promise<void> {
  try {
    await supabase.from('security_audit').insert(event)
  } catch (error) {
    console.error('Failed to log security event:', error)
  }
}

// Rate limiting check
export async function checkRateLimit(
  user_id: string | null,
  endpoint: string,
  config: RateLimitConfig
): Promise<{ allowed: boolean; remaining: number; resetTime: Date }> {
  try {
    const { data, error } = await supabase.rpc('check_rate_limit', {
      p_user_id: user_id,
      p_endpoint: endpoint,
      p_limit: config.requests,
      p_window_minutes: config.window
    })

    if (error) throw error

    return {
      allowed: data.allowed,
      remaining: data.remaining,
      resetTime: new Date(data.reset_time)
    }
  } catch (error) {
    console.error('Rate limit check failed:', error)
    // Fail open - allow request if rate limit check fails
    return { allowed: true, remaining: config.requests - 1, resetTime: new Date() }
  }
}

// Detect suspicious activity
export async function detectSuspiciousActivity(user_id: string): Promise<ThreatLevel> {
  try {
    const { data, error } = await supabase.rpc('detect_suspicious_activity', {
      p_user_id: user_id
    })

    if (error) throw error

    return data as ThreatLevel
  } catch (error) {
    console.error('Suspicious activity detection failed:', error)
    return ThreatLevel.LOW
  }
}

// Get client IP address
export function getClientIP(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for')
  const realIP = request.headers.get('x-real-ip')
  
  if (forwarded) {
    return forwarded.split(',')[0].trim()
  }
  
  if (realIP) {
    return realIP
  }
  
  return request.ip || '127.0.0.1'
}

// Validate input against common attacks
export function sanitizeInput(input: string): string {
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '')
    .trim()
}

// GDPR data export
export async function exportUserData(user_id: string): Promise<Record<string, any>> {
  try {
    const { data, error } = await supabase.rpc('export_user_data', {
      p_user_id: user_id
    })

    if (error) throw error

    return data
  } catch (error) {
    console.error('User data export failed:', error)
    throw new Error('Failed to export user data')
  }
}

// Encryption helpers
export async function encryptSensitiveData(data: string, key_id?: string): Promise<{ encrypted: string; key_id: string }> {
  // For now, return base64 encoded data with a mock key ID
  // In production, use actual encryption with stored keys
  const encrypted = Buffer.from(data).toString('base64')
  const keyId = key_id || `key_${Date.now()}`
  
  return { encrypted, key_id: keyId }
}

export async function decryptSensitiveData(encrypted: string, key_id: string): Promise<string> {
  // For now, decode base64
  // In production, use actual decryption with stored keys
  return Buffer.from(encrypted, 'base64').toString('utf-8')
}

// Security headers
export const SECURITY_HEADERS = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'",
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(self), geolocation=()'
}

// Brute force detection
export async function detectBruteForce(ip: string): Promise<boolean> {
  try {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000)
    
    const { count, error } = await supabase
      .from('security_audit')
      .select('*', { count: 'exact' })
      .eq('event_type', 'failed_login')
      .eq('ip_address', ip)
      .gte('created_at', oneHourAgo.toISOString())

    if (error) throw error

    // More than 5 failed attempts in 1 hour indicates brute force
    return (count || 0) > 5
  } catch (error) {
    console.error('Brute force detection failed:', error)
    return false
  }
}