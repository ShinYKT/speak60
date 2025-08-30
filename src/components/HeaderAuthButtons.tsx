'use client'

import { useAuth } from '@/hooks/useAuth'
import { useState } from 'react'

export default function HeaderAuthButtons() {
  const { user, isAuthenticated, isLoading, signOut } = useAuth()
  const [isSigningOut, setIsSigningOut] = useState(false)

  const handleSignOut = async () => {
    setIsSigningOut(true)
    const { error } = await signOut()
    if (error) {
      console.error('Sign out error:', error)
      // Could show a toast notification here
    }
    setIsSigningOut(false)
  }

  if (isLoading) {
    return (
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 border-2 border-amber-300 border-t-transparent rounded-full animate-spin"></div>
      </div>
    )
  }

  if (isAuthenticated && user) {
    return (
      <div className="flex items-center gap-2">
        <div className="text-sm text-amber-800 hidden sm:block">
          {user.email}
        </div>
        <button
          onClick={handleSignOut}
          disabled={isSigningOut}
          className={`text-sm px-4 py-2 rounded-lg transition-colors border ${
            isSigningOut
              ? 'bg-gray-200 text-gray-400 cursor-not-allowed border-gray-300'
              : 'bg-white/50 hover:bg-white/70 text-amber-800 border-amber-300'
          }`}
        >
          {isSigningOut ? 'ログアウト中...' : 'ログアウト'}
        </button>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => window.location.href = '/auth/login'}
        className="text-sm bg-white/50 hover:bg-white/70 text-amber-800 px-4 py-2 rounded-lg transition-colors border border-amber-300"
      >
        ログイン
      </button>
      <button
        onClick={() => window.location.href = '/auth/signup'}
        className="text-sm bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600 text-white px-4 py-2 rounded-lg transition-all"
      >
        新規登録
      </button>
    </div>
  )
}