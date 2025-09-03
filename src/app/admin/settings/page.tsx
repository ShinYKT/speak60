'use client'

import { useState, useEffect } from 'react'
import AdminLayout from '@/components/admin/AdminLayout'
import { isSupabaseConfigured } from '@/lib/supabase-admin'

interface SystemStatus {
  supabase: boolean
  database: boolean
  stripe: boolean
  audio: boolean
}

export default function AdminSettings() {
  const [systemStatus, setSystemStatus] = useState<SystemStatus>({
    supabase: false,
    database: false,
    stripe: false,
    audio: false
  })
  const [loading, setLoading] = useState(true)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    checkSystemStatus()
  }, [])

  const checkSystemStatus = async () => {
    try {
      setLoading(true)
      
      // Check Supabase configuration
      const supabaseConfigured = isSupabaseConfigured()
      
      // Check environment variables (client-side only)
      const stripeConfigured = mounted ? !!process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY : false
      
      const audioConfigured = mounted ? !!process.env.NEXT_PUBLIC_AUDIO_CDN_URL : false

      setSystemStatus({
        supabase: supabaseConfigured,
        database: supabaseConfigured, // Database depends on Supabase
        stripe: stripeConfigured,
        audio: audioConfigured
      })
    } catch (error) {
      console.error('Error checking system status:', error)
    } finally {
      setLoading(false)
    }
  }

  const StatusBadge = ({ status, label }: { status: boolean; label: string }) => (
    <div className="flex items-center justify-between p-4 bg-white rounded-lg border border-gray-200">
      <div className="flex items-center space-x-3">
        <div className={`w-3 h-3 rounded-full ${
          status ? 'bg-green-500 animate-pulse' : 'bg-red-500'
        }`}></div>
        <span className="font-medium text-gray-900">{label}</span>
      </div>
      <span className={`px-2 py-1 rounded text-xs font-medium ${
        status 
          ? 'bg-green-100 text-green-800' 
          : 'bg-red-100 text-red-800'
      }`}>
        {status ? '設定済み' : '未設定'}
      </span>
    </div>
  )

  const configurationSteps = [
    {
      title: 'Supabase設定',
      description: 'データベースとユーザー認証を設定',
      configured: systemStatus.supabase,
      steps: [
        'NEXT_PUBLIC_SUPABASE_URL を設定',
        'NEXT_PUBLIC_SUPABASE_ANON_KEY を設定',
        'SUPABASE_SERVICE_ROLE_KEY を設定'
      ]
    },
    {
      title: 'Stripe設定',
      description: '決済システムの設定',
      configured: systemStatus.stripe,
      steps: [
        'NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY を設定',
        'STRIPE_SECRET_KEY を設定',
        'Webhook エンドポイントを設定'
      ]
    },
    {
      title: '音声CDN設定',
      description: '音声ファイル配信の設定',
      configured: systemStatus.audio,
      steps: [
        'NEXT_PUBLIC_AUDIO_CDN_URL を設定',
        '音声ファイルをアップロード',
        'CORS設定を確認'
      ]
    }
  ]

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-600"></div>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">システム設定</h1>
          <p className="text-gray-600 mt-2">
            Speak60の動作に必要な各種設定の状況を確認できます
          </p>
        </div>

        {/* System Status Overview */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">システム状態</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <StatusBadge status={systemStatus.supabase} label="Supabase接続" />
            <StatusBadge status={systemStatus.database} label="データベース" />
            <StatusBadge status={systemStatus.stripe} label="Stripe決済" />
            <StatusBadge status={systemStatus.audio} label="音声配信" />
          </div>

          <div className="mt-6 p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center">
              <div className={`w-3 h-3 rounded-full mr-3 ${
                Object.values(systemStatus).every(Boolean) 
                  ? 'bg-green-500' 
                  : Object.values(systemStatus).some(Boolean) 
                    ? 'bg-yellow-500' 
                    : 'bg-red-500'
              }`}></div>
              <span className="text-sm font-medium text-gray-900">
                全体システム状態: {
                  Object.values(systemStatus).every(Boolean) 
                    ? '正常稼働中' 
                    : Object.values(systemStatus).some(Boolean) 
                      ? '部分的に稼働中' 
                      : '設定が必要'
                }
              </span>
            </div>
          </div>
        </div>

        {/* Configuration Guide */}
        <div className="space-y-6">
          <h2 className="text-xl font-semibold text-gray-900">設定ガイド</h2>
          
          {configurationSteps.map((config, index) => (
            <div key={index} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-4">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-medium ${
                      config.configured ? 'bg-green-500' : 'bg-gray-400'
                    }`}>
                      {config.configured ? '✓' : index + 1}
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">{config.title}</h3>
                      <p className="text-gray-600 mt-1">{config.description}</p>
                    </div>
                  </div>
                  
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    config.configured 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {config.configured ? '完了' : '設定待ち'}
                  </span>
                </div>

                <div className="mt-4 ml-12">
                  <h4 className="text-sm font-medium text-gray-700 mb-2">設定手順:</h4>
                  <ul className="space-y-1">
                    {config.steps.map((step, stepIndex) => (
                      <li key={stepIndex} className="flex items-center text-sm text-gray-600">
                        <div className="w-1.5 h-1.5 bg-gray-400 rounded-full mr-3"></div>
                        {step}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Environment Information */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">環境情報</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-500">Node.js環境:</span>
                <span className="font-mono">{process.env.NODE_ENV || 'development'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Next.js版:</span>
                <span className="font-mono">14.x</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">デプロイ先:</span>
                <span className="font-mono">Cloudflare Pages</span>
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-500">最終更新:</span>
                <span className="font-mono">{mounted ? new Date().toLocaleDateString('ja-JP') : '----/--/--'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">管理画面版:</span>
                <span className="font-mono">v1.0.0</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">データベース:</span>
                <span className="font-mono">{systemStatus.database ? 'PostgreSQL' : '未設定'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">アクション</h2>
          
          <div className="flex flex-wrap gap-4">
            <button
              onClick={checkSystemStatus}
              className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition-colors"
            >
              状態を再確認
            </button>
            
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
            >
              画面を更新
            </button>
            
            <a
              href="/"
              target="_blank"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              フロント画面を確認
            </a>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}