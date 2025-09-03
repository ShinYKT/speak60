import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'

export async function middleware(req: NextRequest) {
  let res = NextResponse.next({ request: { headers: req.headers } })

  // Set minimal security headers (avoid CSP blocking external auth endpoints)
  res.headers.set('X-Frame-Options', 'DENY')
  res.headers.set('X-Content-Type-Options', 'nosniff')
  res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.headers.set('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=()')

  // Preflight handling for API
  if (req.method === 'OPTIONS') {
    return new NextResponse(null, { status: 200, headers: res.headers })
  }

  // NextAuth セッションからユーザー判定
  let sessionUser: any = null
  if (process.env.TEST_FAKE_AUTH === '1') {
    sessionUser = { id: 'test-user-id', email: 'test@example.com' }
  } else {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET })
    if (token) sessionUser = { id: token.sub, email: token.email }
  }

  const { pathname } = req.nextUrl
  const protectedRoutes = ['/practice', '/vocabulary', '/phrases', '/history', '/account']

  // Redirect unauthenticated users away from protected routes
  if (!sessionUser && protectedRoutes.some((p) => pathname.startsWith(p))) {
    return NextResponse.redirect(new URL('/auth/login', req.url))
  }

  // Redirect signed-in users from landing or auth pages to practice
  if (sessionUser && (pathname === '/' || pathname.startsWith('/auth'))) {
    return NextResponse.redirect(new URL('/practice', req.url))
  }

  return res
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
}
