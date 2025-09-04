'use client'

import { useEffect, useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'

export default function SuccessPage() {
  const [isLoading, setIsLoading] = useState(true)
  const [sessionId, setSessionId] = useState<string | null>(null)

  useEffect(() => {
    try {
      const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '')
      const sessionIdParam = params.get('session_id')
      setSessionId(sessionIdParam)
    } finally {
      setIsLoading(false)
    }
  }, [])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-600 mx-auto mb-4"></div>
          <p className="text-amber-700">処理中...</p>
        </div>
      </div>
    )
  }

  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">読み込み中...</div>}>
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50">
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          {/* Success Header */}
          <div className="bg-gradient-to-r from-teal-500 to-cyan-500 text-white p-8 text-center">
            <div className="text-6xl mb-4">🎉</div>
            <h1 className="text-2xl font-bold mb-2">お支払い完了！</h1>
            <p className="text-teal-100">
              Speak60へようこそ！これで毎日の発音練習ができます。
            </p>
          </div>

          {/* Content */}
          <div className="p-8 space-y-6">
            {/* Session Info */}
            {sessionId && (
              <div className="bg-gray-50 rounded-lg p-4 text-sm text-gray-600">
                <p>セッションID: {sessionId}</p>
              </div>
            )}

            {/* What's Next */}
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">
                これからできること
              </h2>

              <div className="space-y-3">
                <div className="flex items-start gap-4 p-4 bg-teal-50 rounded-lg">
                  <div className="w-8 h-8 bg-teal-500 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                    1
                  </div>
                  <div>
                    <h3 className="font-semibold text-teal-800 mb-1">毎日の発音練習</h3>
                    <p className="text-teal-700 text-sm">
                      365日分のフレーズで、1日1回×約60秒の発音練習ができます
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4 p-4 bg-amber-50 rounded-lg">
                  <div className="w-8 h-8 bg-amber-500 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                    2
                  </div>
                  <div>
                    <h3 className="font-semibold text-amber-800 mb-1">詳細な発音分析</h3>
                    <p className="text-amber-700 text-sm">
                      AIが語彙・発音・イントネーション・ペースを100点満点で採点
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4 p-4 bg-purple-50 rounded-lg">
                  <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                    3
                  </div>
                  <div>
                    <h3 className="font-semibold text-purple-800 mb-1">学習進捗の追跡</h3>
                    <p className="text-purple-700 text-sm">
                      連続学習日数やスコア推移を自動で記録・表示
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Important Info */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h3 className="font-semibold text-blue-800 mb-2">📧 重要なお知らせ</h3>
              <div className="text-blue-700 text-sm space-y-1">
                <p>• 決済完了の確認メールをお送りします</p>
                <p>• サブスクリプションはいつでも解約可能です</p>
                <p>• 7日間の全額返金保証付きです</p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col gap-3 pt-4">
              <Link
                href="/"
                className="primary-btn text-center text-lg py-3"
              >
                🎤 今すぐ練習を始める
              </Link>
              
              <Link
                href="/account"
                className="secondary-btn text-center"
              >
                アカウント設定を見る
              </Link>
            </div>

            {/* Support */}
            <div className="text-center pt-6 border-t border-gray-200">
              <p className="text-gray-600 text-sm mb-2">
                ご質問やサポートが必要でしたら
              </p>
              <a
                href="mailto:support@speak60.app"
                className="text-teal-600 hover:text-teal-800 font-medium text-sm"
              >
                support@speak60.app
              </a>
            </div>
          </div>
        </div>

        {/* Fun Fact */}
        <div className="text-center mt-8 p-4 bg-white/50 rounded-lg">
          <p className="text-amber-700 text-sm">
            💡 <strong>豆知識:</strong> 毎日5分の練習を1年続けると、
            約30時間の発音トレーニングに相当します！
          </p>
        </div>
      </div>
    </div>
    </Suspense>
  )
}
export const dynamic = 'force-dynamic'
