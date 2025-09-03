'use client'

import { useEffect, useState } from 'react'
import AdminLayout from '@/components/admin/AdminLayout'
import { supabaseAdmin } from '@/lib/supabase-admin'

interface DashboardStats {
  totalUsers: number
  activeSubscriptions: number
  totalAttempts: number
  vocabularyWords: number
  todayAttempts: number
  avgScore: number
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchDashboardStats()
  }, [])

  const fetchDashboardStats = async () => {
    try {
      setLoading(true)
      
      // Mock data for development (replace with real data when Supabase is set up)
      const mockStats = {
        totalUsers: 156,
        activeSubscriptions: 23,
        totalAttempts: 1240,
        vocabularyWords: 28,
        todayAttempts: 47,
        avgScore: 78.5
      }
      
      try {
        // Try to get real data from Supabase
        const { count: totalUsers, error: usersError } = await supabaseAdmin
          .from('users')
          .select('*', { count: 'exact', head: true })
        
        if (!usersError) {
          // If users table exists, get other data
          const { count: activeSubscriptions } = await supabaseAdmin
            .from('users')
            .select('*', { count: 'exact', head: true })
            .eq('subscription_status', 'active')
          
          const { count: totalAttempts } = await supabaseAdmin
            .from('attempts')
            .select('*', { count: 'exact', head: true })
          
          const today = new Date().toISOString().split('T')[0]
          const { count: todayAttempts } = await supabaseAdmin
            .from('attempts')
            .select('*', { count: 'exact', head: true })
            .gte('created_at', `${today}T00:00:00.000Z`)
            .lt('created_at', `${today}T23:59:59.999Z`)
          
          const { data: scoreData } = await supabaseAdmin
            .from('attempts')
            .select('score_total')
            .not('score_total', 'is', null)
          
          const avgScore = scoreData && scoreData.length > 0 
            ? scoreData.reduce((sum, attempt) => sum + (attempt.score_total || 0), 0) / scoreData.length
            : 0

          setStats({
            totalUsers: totalUsers || 0,
            activeSubscriptions: activeSubscriptions || 0,
            totalAttempts: totalAttempts || 0,
            vocabularyWords: 28,
            todayAttempts: todayAttempts || 0,
            avgScore: Math.round(avgScore * 10) / 10
          })
        } else {
          // Use mock data if tables don't exist
          setStats(mockStats)
        }
      } catch (supabaseError) {
        console.log('Using mock data - Supabase tables not set up yet')
        setStats(mockStats)
      }
    } catch (err) {
      setError('データの取得に失敗しました')
      console.error('Dashboard stats error:', err)
    } finally {
      setLoading(false)
    }
  }

  const StatCard = ({ title, value, icon, color }: {
    title: string
    value: string | number
    icon: React.ReactNode
    color: string
  }) => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <div className="flex items-center">
        <div className={`p-3 rounded-xl ${color} mr-4`}>
          {icon}
        </div>
        <div>
          <h3 className="text-sm font-medium text-gray-500">{title}</h3>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
        </div>
      </div>
    </div>
  )

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-600"></div>
        </div>
      </AdminLayout>
    )
  }

  if (error) {
    return (
      <AdminLayout>
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <p className="text-red-700">{error}</p>
          <button
            onClick={fetchDashboardStats}
            className="mt-2 text-red-600 hover:text-red-800 font-medium"
          >
            再試行
          </button>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">ダッシュボード</h1>
          <p className="text-gray-600 mt-2">
            Speak60 管理画面の概要です
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <StatCard
            title="総ユーザー数"
            value={stats?.totalUsers || 0}
            color="bg-blue-100 text-blue-600"
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
              </svg>
            }
          />
          
          <StatCard
            title="有料会員数"
            value={stats?.activeSubscriptions || 0}
            color="bg-green-100 text-green-600"
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
              </svg>
            }
          />
          
          <StatCard
            title="総試行回数"
            value={stats?.totalAttempts || 0}
            color="bg-purple-100 text-purple-600"
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            }
          />
          
          <StatCard
            title="単語数"
            value={stats?.vocabularyWords || 0}
            color="bg-amber-100 text-amber-600"
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            }
          />
          
          <StatCard
            title="今日の試行"
            value={stats?.todayAttempts || 0}
            color="bg-indigo-100 text-indigo-600"
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            }
          />
          
          <StatCard
            title="平均スコア"
            value={stats?.avgScore ? `${stats.avgScore}点` : '0点'}
            color="bg-pink-100 text-pink-600"
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
              </svg>
            }
          />
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">クイックアクション</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <a
              href="/admin/vocabulary"
              className="flex items-center p-4 bg-amber-50 rounded-lg hover:bg-amber-100 transition-colors"
            >
              <svg className="w-8 h-8 text-amber-600 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              <div>
                <p className="font-medium text-gray-900">新しい単語を追加</p>
                <p className="text-sm text-gray-600">単語帳に追加</p>
              </div>
            </a>
            
            <a
              href="/admin/users"
              className="flex items-center p-4 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
            >
              <svg className="w-8 h-8 text-blue-600 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
              </svg>
              <div>
                <p className="font-medium text-gray-900">ユーザー管理</p>
                <p className="text-sm text-gray-600">会員情報確認</p>
              </div>
            </a>
            
            <a
              href="/admin/analytics"
              className="flex items-center p-4 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors"
            >
              <svg className="w-8 h-8 text-purple-600 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              <div>
                <p className="font-medium text-gray-900">分析レポート</p>
                <p className="text-sm text-gray-600">利用状況確認</p>
              </div>
            </a>
            
            <button
              onClick={fetchDashboardStats}
              className="flex items-center p-4 bg-green-50 rounded-lg hover:bg-green-100 transition-colors"
            >
              <svg className="w-8 h-8 text-green-600 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <div>
                <p className="font-medium text-gray-900">データ更新</p>
                <p className="text-sm text-gray-600">最新情報に更新</p>
              </div>
            </button>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}