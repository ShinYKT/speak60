'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'

export default function SignupPage() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const router = useRouter()
  const { signInWithEmail, isLoading, isAuthenticated } = useAuth()

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      router.push('/')
    }
  }, [isAuthenticated, router])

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
        text: 'アカウント作成リンクをメールに送信しました。メールをご確認ください。'
      })
      // Clear form
      setEmail('')
    }
  }

  const handleLoginRedirect = () => {
    router.push('/auth/login')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 flex items-center justify-center">
      <div className="max-w-md w-full mx-4">
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-teal-100 to-cyan-100 p-8 text-center">
            <div className="text-4xl mb-3">🎉</div>
            <h1 className="text-2xl font-bold text-teal-900 mb-2">Speak60へようこそ！</h1>
            <p className="text-teal-700">
              メールアドレスでアカウントを作成して、英語発音練習を始めましょう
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
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none transition-colors"
                  required
                  disabled={isLoading}
                />
              </div>

              {/* Features Preview */}
              <div className="bg-gradient-to-r from-teal-50 to-cyan-50 p-4 rounded-lg border border-teal-200">
                <h3 className="font-semibold text-teal-800 mb-3">✨ Speak60でできること</h3>
                <div className="space-y-2 text-sm text-teal-700">
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-teal-500 rounded-full flex items-center justify-center text-white text-xs">✓</div>
                    <span>1日1フレーズ×60秒の発音練習</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-teal-500 rounded-full flex items-center justify-center text-white text-xs">✓</div>
                    <span>AI powered 発音分析・採点</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-teal-500 rounded-full flex items-center justify-center text-white text-xs">✓</div>
                    <span>365日分の学習コンテンツ</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-teal-500 rounded-full flex items-center justify-center text-white text-xs">✓</div>
                    <span>学習進捗の自動追跡</span>
                  </div>
                </div>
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
                    : 'bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600 active:scale-[0.98]'
                }`}
              >
                {isLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    送信中...
                  </span>
                ) : (
                  '無料でアカウントを作成'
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
                  <span className="px-2 bg-white text-gray-500">すでにアカウントをお持ちですか？</span>
                </div>
              </div>

              <button
                onClick={handleLoginRedirect}
                className="w-full py-3 px-4 border border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
              >
                ログインはこちら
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

            {/* Terms & Privacy */}
            <div className="mt-8 p-4 bg-amber-50 border border-amber-200 rounded-lg">
              <p className="text-amber-800 text-sm">
                アカウント作成により、
                <a href="/terms" className="text-amber-900 underline font-medium">利用規約</a>
                および
                <a href="/privacy" className="text-amber-900 underline font-medium">プライバシーポリシー</a>
                に同意したものとみなします。
              </p>
            </div>

            {/* Pricing Info */}
            <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center gap-3 mb-2">
                <div className="text-green-600 text-xl">💰</div>
                <h3 className="font-semibold text-green-800">料金について</h3>
              </div>
              <p className="text-green-700 text-sm">
                <strong>無料体験あり</strong>：まず1回お試しいただけます。<br />
                継続利用は月額100円（いつでも解約可能）
              </p>
            </div>
          </div>
        </div>

        {/* Support */}
        <div className="text-center mt-6 text-sm text-gray-600">
          <p>ご質問は <br />
          <a href="mailto:support@speak60.app" className="text-teal-600 hover:underline font-medium">
            support@speak60.app
          </a> までお気軽にどうぞ</p>
        </div>
      </div>
    </div>
  )
}