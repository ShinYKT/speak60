import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  console.log('Middleware executing for:', request.nextUrl.pathname)
  const response = NextResponse.next()

  // Test header to verify middleware is working
  response.headers.set('X-Test-Middleware', 'working')

  // Apply basic security headers
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('Content-Security-Policy', "default-src 'self'")

  // Apply comprehensive security headers
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  response.headers.set('X-XSS-Protection', '1; mode=block')
  response.headers.set('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=()')
  
  // HSTS only in production with HTTPS
  if (process.env.NODE_ENV === 'production' && request.nextUrl.protocol === 'https:') {
    response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
  }

  // Rate limiting headers for API routes
  if (request.nextUrl.pathname.startsWith('/api/')) {
    // Basic rate limiting info (actual rate limiting is handled in API routes)
    response.headers.set('X-RateLimit-Policy', 'Varies by endpoint and authentication status')
  }

  // CORS headers for API routes
  if (request.nextUrl.pathname.startsWith('/api/')) {
    const origin = request.headers.get('origin')
    const isDevelopment = process.env.NODE_ENV === 'development'
    
    const allowedOrigins = isDevelopment 
      ? ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:3002']
      : ['https://speak60.app', 'https://www.speak60.app']

    if (origin && allowedOrigins.includes(origin)) {
      response.headers.set('Access-Control-Allow-Origin', origin)
    }
    
    response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS')
    response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-CSRF-Token')
    response.headers.set('Access-Control-Allow-Credentials', 'true')
  }

  // Handle preflight OPTIONS requests
  if (request.method === 'OPTIONS') {
    return new NextResponse(null, { status: 200, headers: response.headers })
  }

  // Block suspicious requests
  const userAgent = request.headers.get('user-agent') || ''
  const suspiciousPatterns = [
    /bot/i,
    /crawler/i,
    /scanner/i,
    /sqlmap/i,
    /nmap/i,
    /nikto/i
  ]

  // Only block obviously malicious user agents, not legitimate crawlers
  if (suspiciousPatterns.some(pattern => pattern.test(userAgent)) && 
      !userAgent.includes('Googlebot') && 
      !userAgent.includes('Bingbot')) {
    
    const suspiciousResponse = new NextResponse('Forbidden', { status: 403 })
    suspiciousResponse.headers.set('X-Blocked-Reason', 'Suspicious User Agent')
    return suspiciousResponse
  }

  // Block requests with suspicious paths
  const path = request.nextUrl.pathname
  const suspiciousPaths = [
    '/wp-admin',
    '/admin',
    '/.env',
    '/config',
    '/.git',
    '/backup',
    '/phpmyadmin',
    '/wp-content',
    '/wp-includes'
  ]

  if (suspiciousPaths.some(suspiciousPath => path.startsWith(suspiciousPath))) {
    const suspiciousResponse = new NextResponse('Not Found', { status: 404 })
    suspiciousResponse.headers.set('X-Blocked-Reason', 'Suspicious Path')
    return suspiciousResponse
  }

  // Add request ID for tracking
  const requestId = crypto.randomUUID()
  response.headers.set('X-Request-ID', requestId)

  return response
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
}