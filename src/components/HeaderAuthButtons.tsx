'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useSession, signOut } from 'next-auth/react'

export default function HeaderAuthButtons() {
  const { data: session, status } = useSession()
  const [isSigningOut, setIsSigningOut] = useState(false)

  const handleSignOut = async () => {
    setIsSigningOut(true)
    await signOut({ redirect: true, callbackUrl: '/' })
    setIsSigningOut(false)
  }

  if (status === 'loading') {
    return (
      <div className="flex items-center gap-2">
        <div className="w-24 h-10 bg-amber-200 rounded-lg animate-pulse"></div>
      </div>
    )
  }

  if (session?.user?.email) {
    return (
      <div className="flex items-center gap-2">
        <div className="text-sm text-amber-800 hidden sm:block max-w-xs truncate">
          {session.user.email}
        </div>
        <button
          onClick={handleSignOut}
          disabled={isSigningOut}
          className="text-sm px-4 py-2 rounded-lg transition-colors border bg-white/50 hover:bg-white/70 text-amber-800 border-amber-300"
        >
          {isSigningOut ? '...' : 'ログアウト'}
        </button>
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
