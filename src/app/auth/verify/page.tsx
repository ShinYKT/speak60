'use client'

import { useEffect, useState, Suspense } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

interface VerificationResult {
  success: boolean
  user?: {
    id: string
    email: string
    isNewUser: boolean
  }
  token?: string
  message?: string
  error?: string
}

export default function VerifyMagicLinkPage() {
  const [isVerifying, setIsVerifying] = useState(true)
  const [result, setResult] = useState<VerificationResult | null>(null)
  const router = useRouter()
  const [token, setToken] = useState<string | null>(null)
  const [redirectTo, setRedirectTo] = useState<string | null>(null)

  useEffect(() => {
    const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '')
    const t = params.get('token')
    const r = params.get('redirect')
    setToken(t)
    setRedirectTo(r)
    if (!t) {
      setResult({
        success: false,
        error: 'Magic link token is missing. Please check your email and click the correct link.'
      })
      setIsVerifying(false)
      return
    }

    verifyMagicLink(t)
  }, [])

  const verifyMagicLink = async (token: string) => {
    try {
      // Get anonymous ID if available
      const anonymousId = localStorage.getItem('speak60_anonymous_id')
      
      const response = await fetch('/api/auth/verify-magic-link', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          token,
          anonymousId 
        }),
      })

      const data = await response.json()

      if (data.success) {
        // Store authentication token
        localStorage.setItem('speak60_auth_token', data.token)
        localStorage.setItem('speak60_user_id', data.user.id)
        localStorage.setItem('speak60_user_email', data.user.email)

        setResult({
          success: true,
          user: data.user,
          token: data.token,
          message: data.message
        })

        // Redirect after 2 seconds
        setTimeout(() => {
          router.push(redirectTo || '/')
        }, 2000)
        
      } else {
        setResult({
          success: false,
          error: data.error || 'Verification failed'
        })
      }
    } catch (error) {
      console.error('Verification error:', error)
      setResult({
        success: false,
        error: 'Network error. Please check your connection and try again.'
      })
    } finally {
      setIsVerifying(false)
    }
  }

  if (isVerifying) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 flex items-center justify-center">
        <div className="max-w-md w-full mx-4">
          <div className="bg-white rounded-2xl shadow-2xl p-8 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-600 mx-auto mb-4"></div>
            <h1 className="text-2xl font-bold text-amber-900 mb-2">認証中...</h1>
            <p className="text-amber-700">
              Magic linkを確認しています。少々お待ちください。
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">認証中...</div>}>
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 flex items-center justify-center">
      <div className="max-w-md w-full mx-4">
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          {result?.success ? (
            // Success state
            <>
              <div className="bg-gradient-to-r from-teal-500 to-cyan-500 text-white p-8 text-center">
                <div className="text-6xl mb-4">✅</div>
                <h1 className="text-2xl font-bold mb-2">
                  {result.user?.isNewUser ? 'アカウント作成完了！' : 'ログイン成功！'}
                </h1>
                <p className="text-teal-100">
                  {result.message}
                </p>
              </div>

              <div className="p-8">
                <div className="bg-teal-50 border border-teal-200 rounded-lg p-4 mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-teal-500 rounded-full flex items-center justify-center text-white font-bold">
                      {result.user?.email?.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="font-semibold text-teal-800">
                        {result.user?.email}
                      </div>
                      <div className="text-teal-600 text-sm">
                        {result.user?.isNewUser ? '新規アカウント' : '既存アカウント'}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="text-center">
                  <div className="animate-pulse text-amber-700 mb-4">
                    🔄 数秒後に自動的にリダイレクトされます...
                  </div>
                  
                  <Link
                    href={redirectTo || '/'}
                    className="primary-btn inline-block"
                  >
                    今すぐ始める
                  </Link>
                </div>
              </div>
            </>
          ) : (
            // Error state
            <>
              <div className="bg-gradient-to-r from-red-500 to-pink-500 text-white p-8 text-center">
                <div className="text-6xl mb-4">❌</div>
                <h1 className="text-2xl font-bold mb-2">認証に失敗しました</h1>
                <p className="text-red-100">
                  Magic linkが無効か、期限切れです。
                </p>
              </div>

              <div className="p-8">
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
                  <p className="text-red-800">
                    {result?.error}
                  </p>
                </div>

                <div className="space-y-3">
                  <Link
                    href="/auth/login"
                    className="primary-btn w-full text-center block"
                  >
                    新しいMagic linkを送信
                  </Link>
                  
                  <Link
                    href="/"
                    className="secondary-btn w-full text-center block"
                  >
                    ホームに戻る
                  </Link>
                </div>

                <div className="mt-6 text-center text-sm text-gray-600">
                  <p>問題が続く場合は、<br />
                  <a href="mailto:support@speak60.app" className="text-teal-600 hover:underline">
                    support@speak60.app
                  </a> までお問い合わせください。</p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
    </Suspense>
  )
}
export const dynamic = 'force-dynamic'
