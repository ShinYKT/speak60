import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const next = url.searchParams.get('next') || '/'
  const session = await getServerSession(authOptions)
  const dest = session ? '/practice' : next
  return NextResponse.redirect(new URL(dest, url.origin))
}
