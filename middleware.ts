import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export async function middleware(req: NextRequest) {
  let res = NextResponse.next({
    request: { headers: req.headers },
  })

  // Set minimal security headers (avoid CSP blocking external auth endpoints)
  res.headers.set('X-Frame-Options', 'DENY')
  res.headers.set('X-Content-Type-Options', 'nosniff')
  res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.headers.set('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=()')

  // Preflight handling for API
  if (req.method === 'OPTIONS') {
    return new NextResponse(null, { status: 200, headers: res.headers })
  }

  // Create Supabase server client and sync auth cookies through middleware
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return req.cookies.get(name)?.value
        },
        set(name: string, value: string, options: any) {
          req.cookies.set({ name, value, ...options })
          res = NextResponse.next({ request: { headers: req.headers } })
          res.cookies.set({ name, value, ...options })
        },
        remove(name: string, options: any) {
          req.cookies.set({ name, value: '', ...options })
          res = NextResponse.next({ request: { headers: req.headers } })
          res.cookies.set({ name, value: '', ...options })
        },
      },
    }
  )

  // テスト/開発用の偽セッション（Playwrightで利用）
  let session: any = null
  if (process.env.TEST_FAKE_AUTH === '1') {
    session = { user: { id: 'test-user-id', email: 'test@example.com' } }
  } else {
    const {
      data: { session: realSession },
    } = await supabase.auth.getSession()
    session = realSession
  }

  const { pathname } = req.nextUrl
  const protectedRoutes = ['/practice', '/vocabulary', '/phrases', '/history', '/account']

  // Redirect unauthenticated users away from protected routes
  if (!session && protectedRoutes.some((p) => pathname.startsWith(p))) {
    return NextResponse.redirect(new URL('/auth/login', req.url))
  }

  // Redirect signed-in users from landing or auth pages to practice
  if (session && (pathname === '/' || pathname.startsWith('/auth'))) {
    return NextResponse.redirect(new URL('/practice', req.url))
  }

  return res
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
}
