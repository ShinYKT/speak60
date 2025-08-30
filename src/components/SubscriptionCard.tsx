'use client'

import { useState } from 'react'
import { useSubscriptionManagement } from '@/hooks/useSubscriptionManagement'

interface SubscriptionCardProps {
  onCancelClick?: () => void
  onReactivateClick?: () => void
}

export function SubscriptionCard({ onCancelClick, onReactivateClick }: SubscriptionCardProps) {
  const { 
    subscriptionDetails, 
    loading, 
    error,
    canCancelImmediately,
    canReactivate,
    getStatusColor 
  } = useSubscriptionManagement()
  const [actionLoading, setActionLoading] = useState(false)

  if (loading && !subscriptionDetails) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg p-6 animate-pulse">
        <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
        <div className="space-y-3">
          <div className="h-3 bg-gray-200 rounded w-3/4"></div>
          <div className="h-3 bg-gray-200 rounded w-1/2"></div>
          <div className="h-3 bg-gray-200 rounded w-2/3"></div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-white border border-red-200 rounded-lg p-6">
        <div className="flex items-center mb-4">
          <svg className="h-5 w-5 text-red-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.728-.833-2.498 0L4.316 15.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
          <h3 className="text-lg font-medium text-red-800">サブスクリプション情報の読み込みエラー</h3>
        </div>
        <p className="text-red-700 mb-4">{error}</p>
        <button 
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-red-100 text-red-800 rounded-md hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-red-500"
        >
          再読み込み
        </button>
      </div>
    )
  }

  if (!subscriptionDetails) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <div className="text-center py-8">
          <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
          </svg>
          <h3 className="text-lg font-medium text-gray-900 mb-2">サブスクリプションが見つかりません</h3>
          <p className="text-gray-600">まだサブスクリプションを開始していないようです。</p>
        </div>
      </div>
    )
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ja-JP', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const statusColorClass = getStatusColor(subscriptionDetails.statusInfo.color)

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">
            {subscriptionDetails.plan.name}プラン
          </h3>
          <p className="text-sm text-gray-600">
            {subscriptionDetails.plan.price.formatted} / 月
          </p>
        </div>
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${statusColorClass}`}>
          {subscriptionDetails.statusInfo.label}
        </span>
      </div>

      <div className="space-y-3 mb-6">
        <div className="flex justify-between items-center text-sm">
          <span className="text-gray-600">ステータス:</span>
          <span className="font-medium text-gray-900">{subscriptionDetails.statusInfo.description}</span>
        </div>
        
        {subscriptionDetails.billing.daysRemaining !== null && (
          <div className="flex justify-between items-center text-sm">
            <span className="text-gray-600">
              {subscriptionDetails.cancellation.cancelAtPeriodEnd ? '終了まで:' : '次回請求まで:'}
            </span>
            <span className="font-medium text-gray-900">
              {subscriptionDetails.billing.daysRemaining}日
            </span>
          </div>
        )}
        
        <div className="flex justify-between items-center text-sm">
          <span className="text-gray-600">現在の期間:</span>
          <span className="font-medium text-gray-900">
            {formatDate(subscriptionDetails.currentPeriod.start)} - {formatDate(subscriptionDetails.currentPeriod.end)}
          </span>
        </div>

        {subscriptionDetails.billing.nextBillingDate && (
          <div className="flex justify-between items-center text-sm">
            <span className="text-gray-600">次回請求日:</span>
            <span className="font-medium text-gray-900">
              {formatDate(subscriptionDetails.billing.nextBillingDate)}
            </span>
          </div>
        )}

        <div className="flex justify-between items-center text-sm">
          <span className="text-gray-600">累計支払額:</span>
          <span className="font-medium text-gray-900">
            {subscriptionDetails.billing.totalPaidAmount.formatted}
          </span>
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex space-x-3 pt-4 border-t border-gray-200">
        {canReactivate() && (
          <button
            onClick={() => onReactivateClick?.()}
            disabled={actionLoading}
            className="flex-1 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {actionLoading ? '処理中...' : 'サブスクリプションを再開'}
          </button>
        )}

        {canCancelImmediately() && (
          <button
            onClick={() => onCancelClick?.()}
            disabled={actionLoading}
            className="flex-1 px-4 py-2 border border-red-300 text-red-700 rounded-md hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            サブスクリプションをキャンセル
          </button>
        )}

        {subscriptionDetails.cancellation.cancelAtPeriodEnd && (
          <button
            onClick={() => onReactivateClick?.()}
            disabled={actionLoading}
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            キャンセルを取り消す
          </button>
        )}
      </div>

      {/* Cancellation info */}
      {subscriptionDetails.cancellation.canceledAt && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-md">
          <div className="flex">
            <svg className="h-5 w-5 text-red-400 mr-2 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.728-.833-2.498 0L4.316 15.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
            <div>
              <h4 className="text-sm font-medium text-red-800">キャンセル済み</h4>
              <p className="text-sm text-red-700 mt-1">
                {formatDate(subscriptionDetails.cancellation.canceledAt)}にキャンセルされました
                {subscriptionDetails.cancellation.reason && (
                  <>
                    <br />
                    理由: {subscriptionDetails.cancellation.reason}
                  </>
                )}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}