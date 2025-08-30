'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const router = useRouter()
  const searchParams = useSearchParams()
  const { signInWithEmail, isLoading, isAuthenticated } = useAuth()

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      router.push('/')
    }
  }, [isAuthenticated, router])

  // Handle URL error parameters
  useEffect(() => {
    const error = searchParams.get('error')
    if (error) {
      const errorMessages: Record<string, string> = {
        'authentication_failed': '認証に失敗しました。もう一度お試しください。',
        'no_code_provided': 'Magic Linkが正しくありません。新しいリンクをリクエストしてください。'
      }
      setMessage({
        type: 'error',
        text: errorMessages[error] || 'エラーが発生しました。'
      })
    }
  }, [searchParams])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return

    setMessage(null)

    const { error } = await signInWithEmail(email)

    if (error) {
      setMessage({
        type: 'error',
        text: error
      })
    } else {
      setMessage({
        type: 'success',
        text: 'ログイン用リンクをメールに送信しました。メールをご確認ください。'
      })
      // Clear form
      setEmail('')
    }
  }

  const handleSignupRedirect = () => {
    router.push('/auth/signup')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 flex items-center justify-center">
      <div className="max-w-md w-full mx-4">
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-amber-100 to-orange-100 p-8 text-center">
            <div className="text-4xl mb-3">🎤</div>
            <h1 className="text-2xl font-bold text-amber-900 mb-2">Speak60にログイン</h1>
            <p className="text-amber-700">
              メールアドレスを入力すると、ログイン用リンクをお送りします
            </p>
          </div>

          {/* Form */}
          <div className="p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                  メールアドレス
                </label>
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none transition-colors"
                  required
                  disabled={isLoading}
                />
              </div>

              {/* Message */}
              {message && (
                <div className={`p-4 rounded-lg ${
                  message.type === 'success' 
                    ? 'bg-teal-50 border border-teal-200 text-teal-800' 
                    : 'bg-red-50 border border-red-200 text-red-800'
                }`}>
                  {message.text}
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading || !email.trim()}
                className={`w-full py-3 px-4 rounded-lg font-semibold text-white transition-all ${
                  isLoading || !email.trim()
                    ? 'bg-gray-400 cursor-not-allowed'
                    : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 active:scale-[0.98]'
                }`}
              >
                {isLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    送信中...
                  </span>
                ) : (
                  'ログイン用リンクを送信'
                )}
              </button>
            </form>

            {/* Alternative Actions */}
            <div className="mt-8 space-y-4">
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-300" />
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-white text-gray-500">または</span>
                </div>
              </div>

              <button
                onClick={handleSignupRedirect}
                className="w-full py-3 px-4 border border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
              >
                新規アカウントを作成
              </button>

              <div className="text-center">
                <Link
                  href="/"
                  className="text-teal-600 hover:text-teal-800 text-sm font-medium"
                >
                  ← ホームに戻る
                </Link>
              </div>
            </div>

            {/* Info */}
            <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h3 className="font-semibold text-blue-800 mb-2">📧 Magic Link認証について</h3>
              <ul className="text-blue-700 text-sm space-y-1">
                <li>• パスワード不要で安全にログイン</li>
                <li>• リンクは15分間有効</li>
                <li>• メールが届かない場合はスパムフォルダもご確認ください</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Support */}
        <div className="text-center mt-6 text-sm text-gray-600">
          <p>問題が発生した場合は <br />
          <a href="mailto:support@speak60.app" className="text-teal-600 hover:underline font-medium">
            support@speak60.app
          </a> までお問い合わせください</p>
        </div>
      </div>
    </div>
  )
}