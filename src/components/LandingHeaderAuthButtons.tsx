'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

export default function LandingHeaderAuthButtons() {
  const supabase = createClient()
  const [isLoading, setIsLoading] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [email, setEmail] = useState<string | null>(null)

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/auth/session', { credentials: 'include' })
        const data = await res.json()
        setIsAuthenticated(!!data?.isAuthenticated)
        setEmail(data?.user?.email || null)
      } finally {
        setIsLoading(false)
      }
    }
    load()

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAuthenticated(!!session?.user)
      setEmail(session?.user?.email ?? null)
    })

    return () => subscription.unsubscribe()
  }, [supabase])

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    setIsAuthenticated(false)
    setEmail(null)
  }

  if (isLoading) {
    return <div className="w-24 h-10 bg-gray-200 rounded-lg animate-pulse"></div>
  }

  if (isAuthenticated) {
    return (
      <div className="flex items-center gap-2">
        <span className="text-sm text-amber-800 hidden sm:block max-w-xs truncate">{email}</span>
        <Link
          href="/practice"
          className="text-sm bg-teal-500 hover:bg-teal-600 text-white px-4 py-2 rounded-lg transition-colors"
        >
          アプリへ
        </Link>
        <button
          onClick={handleSignOut}
          className="text-sm px-4 py-2 rounded-lg transition-colors border bg-white/50 hover:bg-white/70 text-amber-800 border-amber-300"
        >
          ログアウト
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
