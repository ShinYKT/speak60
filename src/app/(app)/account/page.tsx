'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAppContext } from '@/contexts/AppContext'

export default function AccountPage() {
  const router = useRouter()
  const { subscription } = useAppContext()
  const hasActiveSubscription = subscription.isActive
  const planType = subscription.planType
  const isLoadingSub = subscription.isLoading
  const [subscriptionData, setSubscriptionData] = useState<any>(null)
  const [isLoadingDetails, setIsLoadingDetails] = useState(true)

  useEffect(() => {
    // Load subscription details when component mounts
    const loadSubscriptionDetails = async () => {
      try {
        setIsLoadingDetails(true)
        
        const token = localStorage.getItem('authToken');
        if (!token) {
          setSubscriptionData({
            status: 'inactive',
            planName: 'Speak60 Monthly Subscription',
            amount: '¥100',
            nextBilling: null
          });
          return;
        }

        const response = await fetch('/api/subscription/details', {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          setSubscriptionData({
            status: data.status || (hasActiveSubscription ? 'active' : 'inactive'),
            planName: data.planName || 'Speak60 Monthly Subscription',
            amount: data.amount || '¥100',
            nextBilling: data.nextBilling,
            cancelAtPeriodEnd: data.cancelAtPeriodEnd,
            canceledAt: data.canceledAt
          });
        } else {
          // Fallback to placeholder data
          setSubscriptionData({
            status: hasActiveSubscription ? 'active' : 'inactive',
            planName: 'Speak60 Monthly Subscription',
            amount: '¥100',
            nextBilling: hasActiveSubscription ? '2025-02-28' : null
          });
        }
      } catch (error) {
        console.error('Failed to load subscription details:', error)
        // Fallback data
        setSubscriptionData({
          status: hasActiveSubscription ? 'active' : 'inactive',
          planName: 'Speak60 Monthly Subscription',
          amount: '¥100',
          nextBilling: hasActiveSubscription ? '2025-02-28' : null
        });
      } finally {
        setIsLoadingDetails(false)
      }
    }

    if (!isLoadingSub) {
      loadSubscriptionDetails()
    }
  }, [hasActiveSubscription, isLoadingSub])

  const handleManageSubscription = async () => {
    try {
      const token = localStorage.getItem('authToken');
      if (!token) {
        alert('ログインが必要です');
        return;
      }

      const response = await fetch('/api/billing/portal', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const error = await response.json();
        console.error('Failed to create billing portal session:', error);
        alert('サブスクリプション管理ページを開けませんでした');
        return;
      }

      const { url } = await response.json();
      window.location.href = url;
    } catch (error) {
      console.error('Error opening billing portal:', error);
      alert('エラーが発生しました');
    }
  }

  if (isLoadingSub || isLoadingDetails) {
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        <div className="card-container p-8 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-600 mx-auto mb-4"></div>
          <p className="text-amber-700">アカウント情報を読み込んでいます...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="card-container p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-amber-800">アカウント設定</h1>
            <p className="text-amber-600">サブスクリプションと設定を管理</p>
          </div>
          <button
            onClick={() => router.back()}
            className="text-amber-600 hover:text-amber-800 font-medium"
          >
            ← 戻る
          </button>
        </div>
      </div>

      {/* Subscription Status */}
      <div className="card-container p-6">
        <h2 className="text-xl font-semibold text-amber-800 mb-4">サブスクリプション状況</h2>
        
        {hasActiveSubscription ? (
          <div className="bg-green-50 border-2 border-green-200 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <span className="font-semibold text-green-800">アクティブ</span>
                </div>
                <p className="text-green-700">{subscriptionData?.planName}</p>
                <p className="text-green-600 text-sm">
                  月額 {subscriptionData?.amount} • 次回請求: {subscriptionData?.nextBilling}
                </p>
              </div>
              <div>
                <button
                  onClick={handleManageSubscription}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
                >
                  サブスクリプションの管理
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-amber-50 border-2 border-amber-200 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-3 h-3 bg-amber-500 rounded-full"></div>
                  <span className="font-semibold text-amber-800">未契約</span>
                </div>
                <p className="text-amber-700">現在サブスクリプションに加入していません</p>
                <p className="text-amber-600 text-sm">月額¥100で無制限の発音練習をお楽しみください</p>
              </div>
              <button
                onClick={() => router.push('/?upgrade=true')}
                className="px-6 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 font-medium"
              >
                サブスクリプション開始
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Account Information */}
      <div className="card-container p-6">
        <h2 className="text-xl font-semibold text-amber-800 mb-4">アカウント情報</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-medium text-gray-700 mb-2">プラン詳細</h3>
            <p className="text-gray-600 text-sm">
              プラン: {hasActiveSubscription ? 'Monthly Premium' : 'Free Trial'}
            </p>
            <p className="text-gray-600 text-sm">
              練習回数: {hasActiveSubscription ? '無制限' : '1日2回まで'}
            </p>
          </div>
          
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-medium text-gray-700 mb-2">アプリ設定</h3>
            <p className="text-gray-600 text-sm">通知: 有効</p>
            <p className="text-gray-600 text-sm">言語: 日本語</p>
          </div>
        </div>
      </div>

      {/* Billing History */}
      {hasActiveSubscription && (
        <div className="card-container p-6">
          <h2 className="text-xl font-semibold text-amber-800 mb-4">請求履歴</h2>
          
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center justify-between py-2">
              <div>
                <p className="font-medium text-gray-700">2025/01/29</p>
                <p className="text-gray-600 text-sm">Speak60 Monthly Subscription</p>
              </div>
              <div className="text-right">
                <p className="font-medium text-gray-700">¥100</p>
                <p className="text-green-600 text-sm">完了</p>
              </div>
            </div>
          </div>
          
          <button className="mt-4 text-amber-600 hover:text-amber-800 text-sm font-medium">
            すべての履歴を見る →
          </button>
        </div>
      )}

      {/* Support */}
      <div className="card-container p-6">
        <h2 className="text-xl font-semibold text-amber-800 mb-4">サポート</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-left hover:bg-blue-100">
            <h3 className="font-medium text-blue-800 mb-1">よくある質問</h3>
            <p className="text-blue-600 text-sm">よくある質問と回答を確認</p>
          </button>
          
          <button className="bg-green-50 border border-green-200 rounded-lg p-4 text-left hover:bg-green-100">
            <h3 className="font-medium text-green-800 mb-1">お問い合わせ</h3>
            <p className="text-green-600 text-sm">サポートチームにご連絡</p>
          </button>
        </div>
      </div>
    </div>
  )
}
