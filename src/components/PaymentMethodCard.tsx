'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/hooks/useAuth'

interface PaymentMethod {
  id: string
  type: string
  isDefault: boolean
  card: {
    brand: string
    last4: string
    expMonth: number
    expYear: number
  } | null
  created: number
}

export function PaymentMethodCard() {
  const { user, getToken } = useAuth()
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showUpdateForm, setShowUpdateForm] = useState(false)

  useEffect(() => {
    if (user) {
      loadPaymentMethods()
    }
  }, [user])

  const loadPaymentMethods = async () => {
    if (!user) return
    
    try {
      setLoading(true)
      const token = await getToken()
      
      const response = await fetch('/api/subscription/update-payment', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })
      
      const data = await response.json()
      
      if (data.success) {
        setPaymentMethods(data.paymentMethods)
      } else {
        throw new Error(data.error || 'Failed to load payment methods')
      }
    } catch (err) {
      console.error('Failed to load payment methods:', err)
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }

  const formatCardBrand = (brand: string) => {
    const brandMap: { [key: string]: string } = {
      'visa': 'Visa',
      'mastercard': 'Mastercard',
      'amex': 'American Express',
      'discover': 'Discover',
      'jcb': 'JCB',
      'diners': 'Diners Club',
      'unionpay': 'UnionPay'
    }
    return brandMap[brand] || brand.toUpperCase()
  }

  const getCardIcon = (brand: string) => {
    // You can replace this with actual card brand icons
    const iconMap: { [key: string]: string } = {
      'visa': '💳',
      'mastercard': '💳',
      'amex': '💳',
      'discover': '💳',
      'jcb': '💳',
      'diners': '💳',
      'unionpay': '💳'
    }
    return iconMap[brand] || '💳'
  }

  if (loading) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg p-6 animate-pulse">
        <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
        <div className="space-y-3">
          <div className="h-12 bg-gray-200 rounded"></div>
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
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
          <h3 className="text-lg font-medium text-red-800">支払い方法の読み込みエラー</h3>
        </div>
        <p className="text-red-700 mb-4">{error}</p>
        <button 
          onClick={loadPaymentMethods}
          className="px-4 py-2 bg-red-100 text-red-800 rounded-md hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-red-500"
        >
          再試行
        </button>
      </div>
    )
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-900">支払い方法</h3>
        <button
          onClick={() => setShowUpdateForm(true)}
          className="text-sm text-blue-600 hover:text-blue-800"
        >
          変更
        </button>
      </div>

      {paymentMethods.length === 0 ? (
        <div className="text-center py-8">
          <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
          </svg>
          <h4 className="text-lg font-medium text-gray-900 mb-2">支払い方法が設定されていません</h4>
          <p className="text-gray-600 mb-4">クレジットカードまたはデビットカードを追加してください。</p>
          <button
            onClick={() => setShowUpdateForm(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            支払い方法を追加
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {paymentMethods.map((method) => (
            <div
              key={method.id}
              className={`flex items-center justify-between p-4 border rounded-lg ${
                method.isDefault ? 'border-blue-200 bg-blue-50' : 'border-gray-200'
              }`}
            >
              <div className="flex items-center space-x-3">
                <span className="text-2xl">{method.card ? getCardIcon(method.card.brand) : '💳'}</span>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-medium text-gray-900">
                      {method.card ? formatCardBrand(method.card.brand) : method.type}
                    </span>
                    {method.card && (
                      <span className="text-gray-600">•••• {method.card.last4}</span>
                    )}
                    {method.isDefault && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        既定
                      </span>
                    )}
                  </div>
                  {method.card && (
                    <div className="text-sm text-gray-500">
                      有効期限: {String(method.card.expMonth).padStart(2, '0')}/{method.card.expYear}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center space-x-2">
                {!method.isDefault && (
                  <button
                    className="text-sm text-blue-600 hover:text-blue-800"
                    onClick={() => {
                      // Handle set as default
                      console.log('Set as default:', method.id)
                    }}
                  >
                    既定に設定
                  </button>
                )}
                <button
                  className="text-sm text-red-600 hover:text-red-800"
                  onClick={() => {
                    // Handle remove
                    console.log('Remove payment method:', method.id)
                  }}
                >
                  削除
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showUpdateForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-gray-900">支払い方法の更新</h2>
              <button 
                onClick={() => setShowUpdateForm(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="bg-blue-50 border border-blue-200 rounded-md p-4 mb-4">
              <p className="text-sm text-blue-700">
                Stripeの安全な支払いフォームを使用して支払い方法を更新します。
                カード情報は暗号化されて安全に処理されます。
              </p>
            </div>
            
            <div className="space-y-4">
              {/* Stripe Elements would be integrated here */}
              <div className="p-4 border border-gray-300 rounded-md bg-gray-50">
                <p className="text-sm text-gray-600 text-center">
                  Stripe Elements フォームがここに表示されます
                  <br />
                  <span className="text-xs">（実装には Stripe Elements の統合が必要です）</span>
                </p>
              </div>
              
              <div className="flex space-x-3">
                <button
                  onClick={() => setShowUpdateForm(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  キャンセル
                </button>
                <button
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  onClick={() => {
                    // Handle payment method update
                    setShowUpdateForm(false)
                    // This would integrate with Stripe Elements
                  }}
                >
                  更新
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}