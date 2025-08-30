'use client'

import { useSubscriptionManagement } from '@/hooks/useSubscriptionManagement'

export function BillingHistory() {
  const { billingHistory, loading, error } = useSubscriptionManagement()

  if (loading && billingHistory.length === 0) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex justify-between items-center">
                <div className="flex-1">
                  <div className="h-3 bg-gray-200 rounded w-2/3 mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/3"></div>
                </div>
                <div className="h-3 bg-gray-200 rounded w-16"></div>
              </div>
            ))}
          </div>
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
          <h3 className="text-lg font-medium text-red-800">請求履歴の読み込みエラー</h3>
        </div>
        <p className="text-red-700">{error}</p>
      </div>
    )
  }

  if (billingHistory.length === 0) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <div className="text-center py-8">
          <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <h3 className="text-lg font-medium text-gray-900 mb-2">請求履歴がありません</h3>
          <p className="text-gray-600">まだ請求が発生していません。</p>
        </div>
      </div>
    )
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ja-JP', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid':
        return 'bg-green-100 text-green-800 border-green-200'
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'failed':
        return 'bg-red-100 text-red-800 border-red-200'
      case 'refunded':
        return 'bg-purple-100 text-purple-800 border-purple-200'
      case 'void':
        return 'bg-gray-100 text-gray-800 border-gray-200'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'paid':
        return '支払い完了'
      case 'pending':
        return '処理中'
      case 'failed':
        return '支払い失敗'
      case 'refunded':
        return '返金済み'
      case 'void':
        return '無効'
      default:
        return status
    }
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-semibold text-gray-900">請求履歴</h3>
        <span className="text-sm text-gray-500">{billingHistory.length}件の記録</span>
      </div>

      <div className="space-y-4">
        {billingHistory.map((record) => (
          <div
            key={record.id}
            className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <div className="flex-1">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-3">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(record.status)}`}>
                    {getStatusText(record.status)}
                  </span>
                  <span className="text-lg font-semibold text-gray-900">
                    {record.amount.formatted}
                  </span>
                </div>
                <span className="text-sm text-gray-500">
                  {formatDate(record.billingDate)}
                </span>
              </div>

              <div className="space-y-1">
                {record.description && (
                  <p className="text-sm text-gray-600">{record.description}</p>
                )}
                
                {record.period.start && record.period.end && (
                  <p className="text-sm text-gray-500">
                    期間: {formatDate(record.period.start)} - {formatDate(record.period.end)}
                  </p>
                )}

                {record.paymentMethod && (
                  <p className="text-sm text-gray-500">
                    支払い方法: {record.paymentMethod.brand?.toUpperCase()} •••• {record.paymentMethod.last4}
                  </p>
                )}

                {record.invoice.number && (
                  <div className="flex items-center space-x-4 text-sm">
                    <span className="text-gray-500">
                      請求書番号: {record.invoice.number}
                    </span>
                    {record.invoice.pdfUrl && (
                      <a
                        href={record.invoice.pdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-800 flex items-center"
                      >
                        <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        PDFをダウンロード
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {billingHistory.length >= 12 && (
        <div className="mt-6 text-center">
          <button className="text-sm text-blue-600 hover:text-blue-800">
            さらに読み込む
          </button>
        </div>
      )}
    </div>
  )
}