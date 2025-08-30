'use client'

import { useState, useEffect } from 'react'
import { getStripe } from '@/lib/stripe'
import { useAnonymousUser } from '@/hooks/useAnonymousUser'
import { useAuth } from '@/hooks/useAuth'

interface UpgradeModalProps {
  isOpen: boolean
  onClose: () => void
  trigger?: 'free_attempts_used' | 'manual' | 'post_scoring'
}

export default function UpgradeModal({ isOpen, onClose, trigger = 'manual' }: UpgradeModalProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { anonymousId } = useAnonymousUser()
  const { user, isAuthenticated } = useAuth()

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setError(null)
      setIsLoading(false)
    }
  }, [isOpen])

  const handleUpgrade = async () => {
    if (!anonymousId && !isAuthenticated) {
      setError('認証エラーが発生しました。ページを再読み込みしてください。')
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      // Create checkout session
      const response = await fetch('/api/create-checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          anonymousId,
          email: user?.email,
          userId: user?.id,
          successUrl: `${window.location.origin}/success?session_id={CHECKOUT_SESSION_ID}`,
          cancelUrl: window.location.origin
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || '決済セッションの作成に失敗しました')
      }

      // Redirect to Stripe Checkout
      const stripe = await getStripe()
      if (!stripe) {
        throw new Error('Stripe設定が未完了です。開発モードでは決済機能は利用できません。')
      }

      const { error: stripeError } = await stripe.redirectToCheckout({
        sessionId: data.sessionId
      })

      if (stripeError) {
        throw new Error(stripeError.message || '決済画面への遷移に失敗しました')
      }

    } catch (error) {
      console.error('Upgrade error:', error)
      setError(error instanceof Error ? error.message : '予期しないエラーが発生しました')
    } finally {
      setIsLoading(false)
    }
  }

  const getTriggerMessage = () => {
    switch (trigger) {
      case 'free_attempts_used':
        return {
          title: '無料体験が終了しました',
          subtitle: 'さらに発音練習を続けるには...',
          description: '1日1回の採点で、着実に英語力を向上させましょう'
        }
      case 'post_scoring':
        return {
          title: 'もっと練習を続けませんか？',
          subtitle: '今の調子で継続すれば、きっと上達します！',
          description: '毎日少しずつ、確実に英語力をアップ'
        }
      default:
        return {
          title: 'Speak60で英語力アップ',
          subtitle: '月額100円で毎日の発音練習',
          description: '継続は力なり。小さな積み重ねが大きな成果に'
        }
    }
  }

  const { title, subtitle, description } = getTriggerMessage()

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 z-50"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 rounded-2xl shadow-2xl max-w-md w-full mx-4 overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-amber-100 to-orange-100 p-6 text-center relative">
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2 rounded-full bg-amber-200 text-amber-800 hover:bg-amber-300 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            
            <div className="text-4xl mb-3">🎤</div>
            <h2 className="text-xl font-bold text-amber-900 mb-2">{title}</h2>
            <p className="text-amber-700 text-sm">{subtitle}</p>
          </div>

          {/* Content */}
          <div className="p-6 space-y-4">
            <p className="text-center text-amber-800 text-sm mb-6">{description}</p>
            
            {/* Pricing */}
            <div className="bg-gradient-to-r from-teal-100 to-cyan-100 p-4 rounded-xl text-center border-2 border-teal-200">
              <div className="text-2xl font-bold text-teal-800 mb-1">月額 ¥100</div>
              <div className="text-teal-600 text-sm">いつでも解約可能</div>
            </div>

            {/* Features */}
            <div className="space-y-3">
              <div className="flex items-center gap-3 text-sm text-amber-800">
                <div className="w-5 h-5 bg-teal-500 rounded-full flex items-center justify-center text-white text-xs">✓</div>
                <span>1日1回の発音採点</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-amber-800">
                <div className="w-5 h-5 bg-teal-500 rounded-full flex items-center justify-center text-white text-xs">✓</div>
                <span>詳細な発音分析とフィードバック</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-amber-800">
                <div className="w-5 h-5 bg-teal-500 rounded-full flex items-center justify-center text-white text-xs">✓</div>
                <span>365日分の学習コンテンツ</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-amber-800">
                <div className="w-5 h-5 bg-teal-500 rounded-full flex items-center justify-center text-white text-xs">✓</div>
                <span>学習進捗の自動追跡</span>
              </div>
            </div>

            {/* Transparency message */}
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 text-xs text-orange-700">
              <strong>透明性:</strong> 約¥66〜¥77が運営費を除いて学習システムの開発・改善に使われます。
            </div>

            {/* Error message */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
                {error}
              </div>
            )}

            {/* Actions */}
            <div className="space-y-3 pt-2">
              <button
                onClick={handleUpgrade}
                disabled={isLoading}
                className={`w-full primary-btn text-lg py-3 ${
                  isLoading ? 'opacity-50 cursor-not-allowed' : ''
                }`}
              >
                {isLoading ? (
                  <span className="flex items-center justify-center gap-3">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    処理中...
                  </span>
                ) : (
                  '月額¥100で始める'
                )}
              </button>
              
              <button
                onClick={onClose}
                disabled={isLoading}
                className="w-full secondary-btn"
              >
                後で決める
              </button>
            </div>

            {/* Fine print */}
            <div className="text-center text-xs text-amber-600 pt-2">
              <p>7日間の全額返金保証</p>
              <p>クレジットカード決済（Stripe）</p>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}