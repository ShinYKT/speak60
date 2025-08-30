'use client'

import { useState } from 'react'
import { useRefund } from '@/hooks/useRefund'
import { useSubscription } from '@/hooks/useSubscription'

interface RefundModalProps {
  isOpen: boolean
  onClose: () => void
}

export function RefundModal({ isOpen, onClose }: RefundModalProps) {
  const { subscription } = useSubscription()
  const { refundReasons, createRefundRequest, loading, error, clearError } = useRefund()
  const [selectedReason, setSelectedReason] = useState('')
  const [reasonDetails, setReasonDetails] = useState('')
  const [step, setStep] = useState<'form' | 'confirming' | 'success'>('form')
  const [createdRequest, setCreatedRequest] = useState<any>(null)

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!selectedReason || !subscription) return
    
    try {
      setStep('confirming')
      clearError()
      
      const request = await createRefundRequest({
        subscriptionId: subscription.id,
        reason: selectedReason,
        reasonDetails: reasonDetails || undefined
      })
      
      setCreatedRequest(request)
      setStep('success')
    } catch (err) {
      setStep('form')
      console.error('Refund request failed:', err)
    }
  }

  const handleClose = () => {
    setStep('form')
    setSelectedReason('')
    setReasonDetails('')
    setCreatedRequest(null)
    clearError()
    onClose()
  }

  const formatAmount = (cents: number) => {
    return `¥${Math.round(cents / 100)}`
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-900">
              {step === 'form' ? '返金リクエスト' : 
               step === 'confirming' ? '返金処理中...' : 
               '返金リクエスト完了'}
            </h2>
            <button 
              onClick={handleClose}
              className="text-gray-400 hover:text-gray-600"
              disabled={loading}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
              <div className="flex">
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-red-800">
                    エラー
                  </h3>
                  <p className="mt-1 text-sm text-red-700">{error}</p>
                </div>
              </div>
            </div>
          )}

          {step === 'form' && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
                <div className="flex">
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-blue-800">
                      7日間返金保証
                    </h3>
                    <p className="mt-1 text-sm text-blue-700">
                      サブスクリプション開始から7日以内であれば、理由を問わず全額返金いたします。
                      返金は2-5営業日以内に処理されます。
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="reason" className="block text-sm font-medium text-gray-700 mb-2">
                  返金理由 <span className="text-red-500">*</span>
                </label>
                <select
                  id="reason"
                  value={selectedReason}
                  onChange={(e) => setSelectedReason(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  <option value="">理由を選択してください</option>
                  {refundReasons.map((reason) => (
                    <option key={reason.code} value={reason.code}>
                      {reason.text}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="details" className="block text-sm font-medium text-gray-700 mb-2">
                  詳細（任意）
                </label>
                <textarea
                  id="details"
                  value={reasonDetails}
                  onChange={(e) => setReasonDetails(e.target.value)}
                  placeholder="返金理由の詳細があればご記入ください..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent h-24 resize-none"
                />
              </div>

              <div className="border-t pt-4">
                <div className="flex justify-between items-center mb-4">
                  <span className="text-sm text-gray-600">返金予定額:</span>
                  <span className="font-medium text-gray-900">{formatAmount(10000)}</span>
                </div>
                
                <div className="flex space-x-3">
                  <button
                    type="button"
                    onClick={handleClose}
                    className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    disabled={loading}
                  >
                    キャンセル
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-50"
                    disabled={loading || !selectedReason}
                  >
                    {loading ? '処理中...' : '返金をリクエスト'}
                  </button>
                </div>
              </div>
            </form>
          )}

          {step === 'confirming' && (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">返金リクエストを処理しています...</p>
            </div>
          )}

          {step === 'success' && createdRequest && (
            <div className="text-center py-4">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-4">
                <svg className="h-6 w-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                返金リクエストを受け付けました
              </h3>
              
              <p className="text-sm text-gray-600 mb-4">
                返金は2-5営業日以内に処理され、元のお支払い方法に返金されます。
                処理状況はアカウント設定で確認できます。
              </p>
              
              <div className="bg-gray-50 rounded-md p-3 text-sm text-left mb-4">
                <div className="grid grid-cols-2 gap-2">
                  <span className="text-gray-600">リクエスト ID:</span>
                  <span className="font-mono text-xs">{createdRequest.id}</span>
                  <span className="text-gray-600">金額:</span>
                  <span>{formatAmount(createdRequest.amountCents)}</span>
                  <span className="text-gray-600">ステータス:</span>
                  <span className="capitalize">{createdRequest.status}</span>
                </div>
              </div>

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