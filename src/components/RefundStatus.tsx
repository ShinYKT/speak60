'use client'

import { useRefund } from '@/hooks/useRefund'

export function RefundStatus() {
  const { refundRequests, loading } = useRefund()

  if (loading && refundRequests.length === 0) {
    return (
      <div className="animate-pulse">
        <div className="h-4 bg-gray-200 rounded w-1/4 mb-2"></div>
        <div className="h-16 bg-gray-200 rounded"></div>
      </div>
    )
  }

  if (refundRequests.length === 0) {
    return null
  }

  const formatAmount = (cents: number) => {
    return `¥${Math.round(cents / 100)}`
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ja-JP', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'approved':
        return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'processed':
        return 'bg-green-100 text-green-800 border-green-200'
      case 'failed':
        return 'bg-red-100 text-red-800 border-red-200'
      case 'cancelled':
        return 'bg-gray-100 text-gray-800 border-gray-200'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending':
        return '処理待ち'
      case 'approved':
        return '承認済み'
      case 'processed':
        return '返金完了'
      case 'failed':
        return '失敗'
      case 'cancelled':
        return 'キャンセル'
      default:
        return status
    }
  }

  const getReasonText = (reasonCode: string) => {
    const reasonMap: { [key: string]: string } = {
      'not_satisfied': 'サービスに満足できませんでした',
      'technical_issues': '技術的な問題がありました',
      'accidental_purchase': '間違って購入してしまいました',
      'changed_mind': '考えが変わりました',
      'financial_reasons': '経済的な理由',
      'found_alternative': '他のサービスを見つけました',
      'other': 'その他'
    }
    return reasonMap[reasonCode] || reasonCode
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-medium text-gray-900">返金リクエスト履歴</h3>
      
      <div className="space-y-3">
        {refundRequests.map((request) => (
          <div
            key={request.id}
            className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm"
          >
            <div className="flex justify-between items-start mb-3">
              <div>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(
                    request.status
                  )}`}
                >
                  {getStatusText(request.status)}
                </span>
                <p className="text-sm text-gray-500 mt-1">
                  {formatDate(request.requestedAt)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-lg font-semibold text-gray-900">
                  {formatAmount(request.amountCents)}
                </p>
                {request.daysSinceSubscription !== undefined && (
                  <p className="text-xs text-gray-500">
                    登録から{request.daysSinceSubscription}日後
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <div>
                <span className="text-sm font-medium text-gray-700">理由: </span>
                <span className="text-sm text-gray-600">
                  {getReasonText(request.reason)}
                </span>
              </div>
              
              {request.reasonDetails && (
                <div>
                  <span className="text-sm font-medium text-gray-700">詳細: </span>
                  <span className="text-sm text-gray-600">{request.reasonDetails}</span>
                </div>
              )}

              {request.processedAt && (
                <div>
                  <span className="text-sm font-medium text-gray-700">処理完了: </span>
                  <span className="text-sm text-gray-600">
                    {formatDate(request.processedAt)}
                  </span>
                </div>
              )}

              {request.failureReason && (
                <div>
                  <span className="text-sm font-medium text-red-700">失敗理由: </span>
                  <span className="text-sm text-red-600">{request.failureReason}</span>
                </div>
              )}

              {request.stripeRefundId && (
                <div>
                  <span className="text-sm font-medium text-gray-700">返金ID: </span>
                  <span className="text-sm font-mono text-gray-600 text-xs">
                    {request.stripeRefundId}
                  </span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}