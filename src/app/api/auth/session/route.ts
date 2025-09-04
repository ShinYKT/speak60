import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'

export async function GET() {
  try {
    // テスト用: 環境変数で偽セッションを有効化
    if (process.env.TEST_FAKE_AUTH === '1') {
      return NextResponse.json({
        user: { id: 'test-user-id', email: 'test@example.com' },
        isAuthenticated: true,
      })
    }

    const session = await getServerSession(authOptions)
    const user = session?.user ? { id: (session.user as any).id ?? '', email: session.user.email ?? '' } : null

    return NextResponse.json({
      user,
      isAuthenticated: !!session?.user,
    })
  } catch (e: any) {
    return NextResponse.json({ user: null, isAuthenticated: false, error: e?.message || 'unknown' }, { status: 200 })
  }
}
