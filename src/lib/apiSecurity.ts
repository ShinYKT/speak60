import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { securityMiddleware, secureResponse, validateInput } from '@/middleware/security'
import { logSecurityEvent, getClientIP } from '@/lib/security'

export interface SecureAPIHandler {
  GET?: (request: NextRequest, context: APIContext) => Promise<NextResponse>
  POST?: (request: NextRequest, context: APIContext) => Promise<NextResponse>
  PUT?: (request: NextRequest, context: APIContext) => Promise<NextResponse>
  PATCH?: (request: NextRequest, context: APIContext) => Promise<NextResponse>
  DELETE?: (request: NextRequest, context: APIContext) => Promise<NextResponse>
}

export interface APIContext {
  user: any | null
  userId: string | null
  ip: string
  userAgent: string
}

export interface SecurityOptions {
  requireAuth?: boolean
  rateLimit?: {
    requests: number
    window: number // minutes
  }
  validateCSRF?: boolean
  logActivity?: boolean
  sanitizeInput?: boolean
}

// Secure API wrapper that applies security measures to all endpoints
export function createSecureAPI(
  handlers: SecureAPIHandler,
  options: SecurityOptions = {}
) {
  const defaultOptions: SecurityOptions = {
    requireAuth: false,
    logActivity: true,
    sanitizeInput: true,
    validateCSRF: false,
    ...options
  }

  return {
    async GET(request: NextRequest) {
      return handleSecureRequest(request, 'GET', handlers.GET, defaultOptions)
    },
    async POST(request: NextRequest) {
      return handleSecureRequest(request, 'POST', handlers.POST, defaultOptions)
    },
    async PUT(request: NextRequest) {
      return handleSecureRequest(request, 'PUT', handlers.PUT, defaultOptions)
    },
    async PATCH(request: NextRequest) {
      return handleSecureRequest(request, 'PATCH', handlers.PATCH, defaultOptions)
    },
    async DELETE(request: NextRequest) {
      return handleSecureRequest(request, 'DELETE', handlers.DELETE, defaultOptions)
    }
  }
}

async function handleSecureRequest(
  request: NextRequest,
  method: string,
  handler: ((request: NextRequest, context: APIContext) => Promise<NextResponse>) | undefined,
  options: SecurityOptions
): Promise<NextResponse> {
  const startTime = Date.now()

  try {
    // Get user session using next-auth
    const session = await getServerSession(authOptions)
    const user = session?.user || null
    const userId = user?.id || null

    // Check if authentication is required
    if (options.requireAuth && !user) {
      await logSecurityEvent({
        eventType: 'unauthorized_access_attempt',
        userId: null,
        ipAddress: getClientIP(request),
        userAgent: request.headers.get('user-agent'),
        details: { method, path: request.nextUrl.pathname }
      })

      return secureResponse({ error: 'Authentication required' }, 401)
    }

    // Apply security middleware
    const securityCheck = await securityMiddleware(request, userId)
    if (securityCheck) return securityCheck

    // Create API context
    const context: APIContext = {
      user,
      userId,
      ip: getClientIP(request),
      userAgent: request.headers.get('user-agent') || ''
    }

    // CSRF validation for state-changing methods
    if (options.validateCSRF && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      const csrfToken = request.headers.get('x-csrf-token')
      const sessionToken = request.headers.get('authorization')
      
      if (!csrfToken || !sessionToken || !validateCSRFToken(csrfToken, sessionToken)) {
        await logSecurityEvent({
          eventType: 'csrf_validation_failed',
          userId: userId,
          ipAddress: context.ip,
          userAgent: context.userAgent,
          details: { method, path: request.nextUrl.pathname }
        })

        return secureResponse({ error: 'Invalid CSRF token' }, 403)
      }
    }

    // Check if handler exists
    if (!handler) {
      return secureResponse({ error: `Method ${method} not allowed` }, 405)
    }

    // Log API access
    if (options.logActivity) {
      await logSecurityEvent({
        eventType: 'api_request_start',
        userId: userId,
        ipAddress: context.ip,
        userAgent: context.userAgent,
        details: { method, path: request.nextUrl.pathname }
      })
    }

    // Call the actual handler
    const response = await handler(request, context)

    // Log completion
    if (options.logActivity) {
      await logSecurityEvent({
        eventType: 'api_request_complete',
        userId: userId,
        ipAddress: context.ip,
        userAgent: context.userAgent,
        details: { 
          method, 
          path: request.nextUrl.pathname,
          status: response.status,
          duration: Date.now() - startTime
        }
      })
    }

    return response

  } catch (error) {
    console.error(`API ${method} error:`, error)

    // Log security error
    await logSecurityEvent({
      eventType: 'api_error',
      userId: null,
      ipAddress: getClientIP(request),
      userAgent: request.headers.get('user-agent'),
      details: { 
        method,
        path: request.nextUrl.pathname,
        error: error instanceof Error ? error.message : 'Unknown error',
        duration: Date.now() - startTime
      }
    })

    return secureResponse(
      { 
        error: 'Internal server error',
        reference: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
      },
      500
    )
  }
}

// Simple CSRF token validation (in production, use proper CSRF protection)
function validateCSRFToken(csrfToken: string, sessionToken: string): boolean {
  // Basic validation - in production, implement proper CSRF token validation
  // This could use double-submit cookies, synchronizer tokens, etc.
  return csrfToken.length > 10 && sessionToken.length > 10
}

// Input sanitization for API requests
export function sanitizeAPIInput(input: any): any {
  if (typeof input === 'string') {
    return input
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/javascript:/gi, '')
      .replace(/on\w+\s*=/gi, '')
      .trim()
  }
  
  if (Array.isArray(input)) {
    return input.map(sanitizeAPIInput)
  }
  
  if (input && typeof input === 'object') {
    const sanitized: any = {}
    for (const [key, value] of Object.entries(input)) {
      sanitized[key] = sanitizeAPIInput(value)
    }
    return sanitized
  }
  
  return input
}

// Rate limiting for specific operations
export const API_RATE_LIMITS = {
  SCORING: { requests: 10, window: 60 }, // 10 per hour
  SUBSCRIPTION: { requests: 20, window: 60 }, // 20 per hour  
  REFUND: { requests: 5, window: 1440 }, // 5 per day
  AUTH: { requests: 10, window: 60 }, // 10 per hour
  GDPR: { requests: 3, window: 1440 } // 3 per day
}

// Security headers for API responses
export function addSecurityHeaders(response: NextResponse): NextResponse {
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('X-XSS-Protection', '1; mode=block')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  response.headers.set('Content-Security-Policy', "default-src 'none'")
  
  return response
}

// Validate file uploads
export interface FileUploadOptions {
  maxSize: number
  allowedTypes: string[]
  allowedExtensions: string[]
}

export function validateFileUpload(
  file: File, 
  options: FileUploadOptions
): { valid: boolean; error?: string } {
  // Check file size
  if (file.size > options.maxSize) {
    return {
      valid: false,
      error: `File size ${file.size} exceeds maximum allowed size ${options.maxSize}`
    }
  }

  // Check file type
  if (!options.allowedTypes.includes(file.type)) {
    return {
      valid: false,
      error: `File type ${file.type} is not allowed`
    }
  }

  // Check file extension
  const extension = file.name.split('.').pop()?.toLowerCase()
  if (!extension || !options.allowedExtensions.includes(extension)) {
    return {
      valid: false,
      error: `File extension .${extension} is not allowed`
    }
  }

  return { valid: true }
}

// Audio file validation specifically for Speak60
export const AUDIO_UPLOAD_OPTIONS: FileUploadOptions = {
  maxSize: 10 * 1024 * 1024, // 10MB
  allowedTypes: [
    'audio/webm',
    'audio/mp4',
    'audio/mpeg',
    'audio/wav',
    'audio/ogg'
  ],
  allowedExtensions: ['webm', 'mp4', 'mp3', 'wav', 'ogg', 'm4a']
}

export function validateAudioUpload(file: File) {
  return validateFileUpload(file, AUDIO_UPLOAD_OPTIONS)
}