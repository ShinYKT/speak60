'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useSession, signOut } from 'next-auth/react'

export default function LandingHeaderAuthButtons() {
  const { data: session, status } = useSession()
  const [email, setEmail] = useState<string | null>(null)

  useEffect(() => {
    setEmail(session?.user?.email ?? null)
  }, [session])

  if (status === 'loading') {
    return <div className="w-24 h-10 bg-gray-200 rounded-lg animate-pulse"></div>
  }

  if (session?.user) {
    return (
      <div className="flex items-center gap-2">
        <span className="text-sm text-amber-800 hidden sm:block max-w-xs truncate">{email}</span>
        <Link href="/practice" className="text-sm bg-teal-500 hover:bg-teal-600 text-white px-4 py-2 rounded-lg transition-colors">アプリへ</Link>
        <button onClick={() => signOut({ redirect: true, callbackUrl: '/' })} className="text-sm px-4 py-2 rounded-lg transition-colors border bg-white/50 hover:bg-white/70 text-amber-800 border-amber-300">ログアウト</button>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2">
      <Link
        href="/auth/login"
        className="text-sm bg-white/50 hover:bg-white/70 text-amber-800 px-4 py-2 rounded-lg transition-colors border border-amber-300"
      >
        ログイン
      </Link>
      <Link
        href="/auth/signup"
        className="text-sm bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600 text-white px-4 py-2 rounded-lg transition-all"
      >
        新規登録
      </Link>
    </div>
  )
}
