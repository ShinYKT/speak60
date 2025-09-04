import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { 
  checkRateLimit, 
  logSecurityEvent, 
  getClientIP, 
  sanitizeInput, 
  detectBruteForce,
  SECURITY_HEADERS,
  ThreatLevel 
} from '@/lib/security'

export interface RateLimitRule {
  path: string
  authenticated: { requests: number; window: number }
  anonymous: { requests: number; window: number }
}

// Rate limit configurations
export const RATE_LIMITS: RateLimitRule[] = [
  {
    path: '/api/score',
    authenticated: { requests: 10, window: 60 }, // 10 per hour
    anonymous: { requests: 1, window: 1440 } // 1 per day
  },
  {
    path: '/api/refund',
    authenticated: { requests: 5, window: 1440 }, // 5 per day
    anonymous: { requests: 0, window: 1440 } // None for anonymous
  },
  {
    path: '/api/subscription',
    authenticated: { requests: 20, window: 60 }, // 20 per hour
    anonymous: { requests: 0, window: 1440 } // None for anonymous
  },
  {
    path: '/api/auth',
    authenticated: { requests: 10, window: 60 }, // 10 per hour
    anonymous: { requests: 5, window: 60 } // 5 per hour
  }
]

export async function securityMiddleware(
  request: NextRequest,
  userId?: string
): Promise<NextResponse | null> {
  const ip = getClientIP(request)
  const userAgent = request.headers.get('user-agent') || ''
  const path = request.nextUrl.pathname

  try {
    // Check for brute force attacks
    if (await detectBruteForce(ip)) {
      await logSecurityEvent({
        eventType: 'brute_force_detected',
        userId: userId,
        ipAddress: ip,
        userAgent: userAgent,
        details: { path, blocked: true }
      })

      return new NextResponse(
        JSON.stringify({ error: 'Too many failed attempts. Please try again later.' }),
        { 
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            ...SECURITY_HEADERS
          }
        }
      )
    }

    // Apply rate limiting
    const rateLimit = RATE_LIMITS.find(rule => path.startsWith(rule.path))
    if (rateLimit) {
      const config = userId ? rateLimit.authenticated : rateLimit.anonymous
      
      if (config.requests === 0) {
        // Endpoint not allowed for anonymous users
        return new NextResponse(
          JSON.stringify({ error: 'Authentication required' }),
          { 
            status: 401,
            headers: {
              'Content-Type': 'application/json',
              ...SECURITY_HEADERS
            }
          }
        )
      }

      const rateLimitResult = await checkRateLimit(userId || null, path, config)
      
      if (!rateLimitResult.allowed) {
        await logSecurityEvent({
          eventType: 'rate_limit_exceeded',
          userId: userId,
          ipAddress: ip,
          userAgent: userAgent,
          details: { 
            path, 
            limit: config.requests, 
            window: config.window,
            resetTime: rateLimitResult.resetTime.toISOString()
          }
        })

        return new NextResponse(
          JSON.stringify({ 
            error: 'Rate limit exceeded',
            resetTime: rateLimitResult.resetTime.toISOString()
          }),
          { 
            status: 429,
            headers: {
              'Content-Type': 'application/json',
              'X-RateLimit-Remaining': rateLimitResult.remaining.toString(),
              'X-RateLimit-Reset': Math.floor(rateLimitResult.resetTime.getTime() / 1000).toString(),
              ...SECURITY_HEADERS
            }
          }
        )
      }
    }

    // Log successful access
    await logSecurityEvent({
      eventType: 'api_access',
      userId: userId,
      ipAddress: ip,
      userAgent: userAgent,
      details: { path, method: request.method }
    })

    return null // Continue processing
  } catch (error) {
    console.error('Security middleware error:', error)
    
    await logSecurityEvent({
      eventType: 'security_error',
      userId: userId,
      ipAddress: ip,
      userAgent: userAgent,
      details: { path, error: error instanceof Error ? error.message : 'Unknown error' }
    })

    return null // Continue processing on security middleware errors
  }
}

// Input validation middleware
export function validateInput(data: Record<string, any>): Record<string, any> {
  const sanitized: Record<string, any> = {}
  
  for (const [key, value] of Object.entries(data)) {
    if (typeof value === 'string') {
      sanitized[key] = sanitizeInput(value)
    } else {
      sanitized[key] = value
    }
  }
  
  return sanitized
}

// Response with security headers
export function secureResponse(
  data: any, 
  status: number = 200,
  additionalHeaders: Record<string, string> = {}
): NextResponse {
  return new NextResponse(
    JSON.stringify(data),
    {
      status,
      headers: {
        'Content-Type': 'application/json',
        ...SECURITY_HEADERS,
        ...additionalHeaders
      }
    }
  )
}