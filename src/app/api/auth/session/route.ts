import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  try {
    // テスト用: 環境変数で偽セッションを有効化
    if (process.env.TEST_FAKE_AUTH === '1') {
      return NextResponse.json({
        user: { id: 'test-user-id', email: 'test@example.com' },
        isAuthenticated: true,
      })
    }

    const cookieStore = cookies()
    const supabase = createClient(cookieStore)
    const { data: { session }, error } = await supabase.auth.getSession()

    if (error) {
      return NextResponse.json({ user: null, isAuthenticated: false, error: error.message }, { status: 200 })
    }

    return NextResponse.json({
      user: session?.user ? { id: session.user.id, email: session.user.email } : null,
      isAuthenticated: !!session?.user,
    })
  } catch (e: any) {
    return NextResponse.json({ user: null, isAuthenticated: false, error: e?.message || 'unknown' }, { status: 200 })
  }
}

