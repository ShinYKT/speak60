'use client'

import { useState } from 'react'
import { useSubscriptionManagement } from '@/hooks/useSubscriptionManagement'

interface CancelSubscriptionModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
}

export function CancelSubscriptionModal({ isOpen, onClose, onSuccess }: CancelSubscriptionModalProps) {
  const { subscriptionDetails, cancelSubscription, loading } = useSubscriptionManagement()
  const [cancelImmediately, setCancelImmediately] = useState(false)
  const [cancellationReason, setCancellationReason] = useState('')
  const [customReason, setCustomReason] = useState('')
  const [step, setStep] = useState<'reason' | 'confirm' | 'processing' | 'success'>('reason')
  const [error, setError] = useState<string | null>(null)

  if (!isOpen) return null

  const reasons = [
    { value: 'too_expensive', label: '料金が高すぎる' },
    { value: 'not_using_enough', label: '十分に使用していない' },
    { value: 'technical_issues', label: '技術的な問題がある' },
    { value: 'found_alternative', label: '他のサービスを見つけた' },
    { value: 'temporary_break', label: '一時的に休止したい' },
    { value: 'other', label: 'その他' }
  ]

  const handleSubmit = async () => {
    try {
      setStep('processing')
      setError(null)

      const finalReason = cancellationReason === 'other' ? customReason : cancellationReason

      await cancelSubscription({
        cancelImmediately,
        cancellationReason: finalReason
      })

      setStep('success')
      onSuccess?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'キャンセルに失敗しました')
      setStep('confirm')
    }
  }

  const handleClose = () => {
    setStep('reason')
    setCancelImmediately(false)
    setCancellationReason('')
    setCustomReason('')
    setError(null)
    onClose()
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ja-JP', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-900">
              {step === 'reason' ? 'サブスクリプションのキャンセル' :
               step === 'confirm' ? 'キャンセルの確認' :
               step === 'processing' ? 'キャンセル処理中...' :
               'キャンセル完了'}
            </h2>
            <button 
              onClick={handleClose}
              className="text-gray-400 hover:text-gray-600"
              disabled={loading || step === 'processing'}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {step === 'reason' && (
            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
                <div className="flex">
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-blue-800">
                      キャンセル前にご確認ください
                    </h3>
                    <p className="mt-1 text-sm text-blue-700">
                      サブスクリプションをキャンセルすると、発音の採点機能が利用できなくなります。
                      期間終了時のキャンセルを選択すると、現在の請求期間終了まで引き続きご利用いただけます。
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  キャンセル理由をお聞かせください <span className="text-red-500">*</span>
                </label>
                <select
                  value={cancellationReason}
                  onChange={(e) => setCancellationReason(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  <option value="">理由を選択してください</option>
                  {reasons.map((reason) => (
                    <option key={reason.value} value={reason.value}>
                      {reason.label}
                    </option>
                  ))}
                </select>
              </div>

              {cancellationReason === 'other' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    詳細な理由
                  </label>
                  <textarea
                    value={customReason}
                    onChange={(e) => setCustomReason(e.target.value)}
                    placeholder="キャンセル理由の詳細をお聞かせください"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent h-20 resize-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  キャンセルのタイミング
                </label>
                <div className="space-y-3">
                  <label className="flex items-start">
                    <input
                      type="radio"
                      name="cancelTiming"
                      value="end_of_period"
                      checked={!cancelImmediately}
                      onChange={() => setCancelImmediately(false)}
                      className="mt-1 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                    />
                    <div className="ml-3">
                      <div className="text-sm font-medium text-gray-900">期間終了時にキャンセル（推奨）</div>
                      <div className="text-sm text-gray-600">
                        {subscriptionDetails?.currentPeriod.end && (
                          <>
                            {formatDate(subscriptionDetails.currentPeriod.end)}まで利用可能
                            <br />
                          </>
                        )}
                        現在の請求期間が終了するまで引き続きご利用いただけます
                      </div>
                    </div>
                  </label>
                  
                  <label className="flex items-start">
                    <input
                      type="radio"
                      name="cancelTiming"
                      value="immediate"
                      checked={cancelImmediately}
                      onChange={() => setCancelImmediately(true)}
                      className="mt-1 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                    />
                    <div className="ml-3">
                      <div className="text-sm font-medium text-gray-900">即座にキャンセル</div>
                      <div className="text-sm text-gray-600">
                        すぐにアクセスが停止されます。未使用期間分は日割り計算でクレジットされます
                      </div>
                    </div>
                  </label>
                </div>
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  onClick={handleClose}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  戻る
                </button>
                <button
                  onClick={() => setStep('confirm')}
                  disabled={!cancellationReason || (cancellationReason === 'other' && !customReason)}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  続行
                </button>
              </div>
            </div>
          )}

          {step === 'confirm' && (
            <div className="space-y-4">
              <div className="bg-red-50 border border-red-200 rounded-md p-4">
                <div className="flex">
                  <svg className="h-5 w-5 text-red-400 mr-3 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.728-.833-2.498 0L4.316 15.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                  <div>
                    <h3 className="text-sm font-medium text-red-800 mb-2">
                      キャンセルの最終確認
                    </h3>
                    <div className="text-sm text-red-700 space-y-1">
                      <p><strong>プラン:</strong> {subscriptionDetails?.plan.name}プラン ({subscriptionDetails?.plan.price.formatted}/月)</p>
                      <p><strong>キャンセル方法:</strong> {cancelImmediately ? '即座にキャンセル' : '期間終了時にキャンセル'}</p>
                      <p><strong>理由:</strong> {cancellationReason === 'other' ? customReason : reasons.find(r => r.value === cancellationReason)?.label}</p>
                      {!cancelImmediately && subscriptionDetails?.currentPeriod.end && (
                        <p><strong>利用終了日:</strong> {formatDate(subscriptionDetails.currentPeriod.end)}</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex space-x-3">
                <button
                  onClick={() => setStep('reason')}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  disabled={loading}
                >
                  戻る
                </button>
                <button
                  onClick={handleSubmit}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-50"
                  disabled={loading}
                >
                  {loading ? '処理中...' : 'キャンセルを確定'}
                </button>
              </div>
            </div>
          )}

          {step === 'processing' && (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">サブスクリプションをキャンセルしています...</p>
            </div>
          )}

          {step === 'success' && (
            <div className="text-center py-4">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-4">
                <svg className="h-6 w-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                キャンセルが完了しました
              </h3>
              
              <p className="text-sm text-gray-600 mb-4">
                {cancelImmediately 
                  ? 'サブスクリプションは即座にキャンセルされました。' 
                  : `サブスクリプションは${subscriptionDetails?.currentPeriod.end ? formatDate(subscriptionDetails.currentPeriod.end) : '期間終了時'}にキャンセルされます。`
                }
              </p>

              <button
                onClick={handleClose}
                className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                閉じる
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}