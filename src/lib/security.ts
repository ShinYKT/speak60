export async function logSecurityEvent(_payload: any) {
  // no-op for now
}

export function getClientIP(req: any): string {
  try {
    return req?.headers?.get?.('x-forwarded-for') || req?.ip || '0.0.0.0'
  } catch {
    return '0.0.0.0'
  }
}

// ----- Added minimal stubs for build/runtime compatibility -----
export type ThreatLevel = 'low' | 'medium' | 'high'

export const SECURITY_HEADERS: Record<string, string> = {
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
}

export async function detectBruteForce(_ip: string): Promise<boolean> {
  return false
}

export async function checkRateLimit(
  _userId: string | null,
  _path: string,
  _config: { requests: number; window: number }
): Promise<{ allowed: boolean; remaining: number; resetTime: Date }> {
  return { allowed: true, remaining: _config.requests, resetTime: new Date(Date.now() + _config.window * 60 * 1000) }
}

export function sanitizeInput(value: string): string {
  return value.replace(/[<>]/g, '')
}

export async function detectSuspiciousActivity(_args?: any): Promise<ThreatLevel> {
  return 'low'
}

export async function exportUserData(_userId: string): Promise<any> {
  return { user: { id: _userId }, data: {} }
}
