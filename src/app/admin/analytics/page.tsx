'use client'

import { useState, useEffect } from 'react'
import AdminLayout from '@/components/admin/AdminLayout'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts'
import { Users, BarChart2, Activity, AlertCircle } from 'lucide-react'

interface KpiData {
  total_users: number
  active_subscriptions: number
  total_scoring_attempts: number
  monthly_conversion_rate: number
}

interface DailySignup {
  signup_date: string
  signup_count: number
}

interface MonthlyRevenue {
  month: string
  revenue: number
}

export default function AnalyticsPage() {
  const [kpis, setKpis] = useState<KpiData | null>(null)
  const [dailySignups, setDailySignups] = useState<DailySignup[]>([])
  const [monthlyRevenue, setMonthlyRevenue] = useState<MonthlyRevenue[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true)
        const response = await fetch('/api/admin/analytics')
        if (!response.ok) {
          throw new Error('Failed to fetch analytics data')
        }
        const data = await response.json()
        setKpis(data.kpis)
        
        // Format data for charts
        const formattedSignups = data.dailySignups.map((d: any) => ({
          ...d,
          signup_date: new Date(d.signup_date).toLocaleDateString('ja-JP', { month: 'numeric', day: 'numeric' })
        }));
        setDailySignups(formattedSignups)

        const formattedRevenue = data.monthlyRevenue.map((d: any) => ({
            ...d,
            month: new Date(d.month).toLocaleDateString('ja-JP', { year: 'numeric', month: 'short' })
        }));
        setMonthlyRevenue(formattedRevenue)

      } catch (err) {
        setError(err instanceof Error ? err.message : 'An unknown error occurred')
      } finally {
        setLoading(false)
      }
    }
    fetchAnalytics()
  }, [])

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
        <div className="bg-red-50 border border-red-200 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-red-800 mb-2 flex items-center"><AlertCircle className="w-5 h-5 mr-2" />エラーが発生しました</h3>
          <p className="text-red-700">{error}</p>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">アナリティクス</h1>
          <p className="text-gray-600 mt-2">
            サービスの主要な指標を確認します。
          </p>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <KpiCard title="総ユーザー数" value={kpis?.total_users} icon={<Users />} />
          <KpiCard title="アクティブ課金ユーザー" value={kpis?.active_subscriptions} icon={<Activity />} />
          <KpiCard title="総採点回数" value={kpis?.total_scoring_attempts} icon={<BarChart2 />} />
          <KpiCard title="月間転換率" value={`${kpis?.monthly_conversion_rate.toFixed(2)}%`} icon={<Users />} />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartContainer title="新規登録ユーザー数 (直近30日)">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={dailySignups}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="signup_date" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="signup_count" fill="#8884d8" name="新規登録者数" />
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
          
          <ChartContainer title="月間収益 (直近12ヶ月)">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={monthlyRevenue}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="revenue" stroke="#82ca9d" name="収益 (円)" />
              </LineChart>
            </ResponsiveContainer>
          </ChartContainer>
        </div>
      </div>
    </AdminLayout>
  )
}

const KpiCard = ({ title, value, icon }: { title: string, value?: number | string, icon: React.ReactNode }) => (
  <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
    <div className="flex items-center">
      <div className="p-3 rounded-xl bg-amber-100 text-amber-600 mr-4">
        {icon}
      </div>
      <div>
        <h3 className="text-sm font-medium text-gray-500">{title}</h3>
        <p className="text-2xl font-bold text-gray-900">{value ?? 'N/A'}</p>
      </div>
    </div>
  </div>
)

const ChartContainer = ({ title, children }: { title: string, children: React.ReactNode }) => (
  <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
    <h3 className="text-lg font-semibold text-gray-900 mb-4">{title}</h3>
    {children}
  </div>
)
