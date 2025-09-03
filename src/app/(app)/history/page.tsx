'use client'

import { useState, useEffect } from 'react'
import { getProgressStats } from '@/lib/progressManager'
import { CalendarDaysIcon, TrophyIcon, FireIcon, ChartBarIcon } from '@heroicons/react/24/outline'

interface HistoryStats {
  totalDays: number
  currentStreak: number
  longestStreak: number
  totalScore: number
  averageScore: number
  recentScores: { day: number, score: number, date: string }[]
}

export default function HistoryPage() {
  const [stats, setStats] = useState<HistoryStats | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const loadStats = () => {
      try {
        const progressStats = getProgressStats()
        
        // Transform progress stats to history stats
        const recentScores = progressStats.completedDays
          .slice(-7) // Last 7 days
          .map(day => ({
            day: day.day,
            score: day.score,
            date: new Date(day.completedAt).toLocaleDateString('ja-JP')
          }))

        const historyStats: HistoryStats = {
          totalDays: progressStats.totalPhrasesCompleted,
          currentStreak: progressStats.streakCount,
          longestStreak: progressStats.streakCount, // TODO: Track separately
          totalScore: progressStats.completedDays.reduce((sum, day) => sum + day.score, 0),
          averageScore: progressStats.completedDays.length > 0 
            ? Math.round(progressStats.completedDays.reduce((sum, day) => sum + day.score, 0) / progressStats.completedDays.length)
            : 0,
          recentScores
        }

        setStats(historyStats)
      } catch (error) {
        console.error('Failed to load history stats:', error)
      } finally {
        setIsLoading(false)
      }
    }

    loadStats()
  }, [])

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        <div className="card-container p-8 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-600 mx-auto mb-4"></div>
          <p className="text-amber-700">学習履歴を読み込み中...</p>
        </div>
      </div>
    )
  }

  if (!stats) {
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        <div className="card-container p-8 text-center">
          <p className="text-red-600">履歴データの読み込みに失敗しました</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="text-center">
        <h1 className="text-2xl font-bold text-amber-900 mb-2">学習履歴</h1>
        <p className="text-amber-700">あなたの学習の進捗を確認しましょう</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Total Days */}
        <div className="card-container p-4 text-center">
          <CalendarDaysIcon className="w-8 h-8 text-amber-600 mx-auto mb-2" />
          <div className="text-2xl font-bold text-amber-900">{stats.totalDays}</div>
          <div className="text-sm text-amber-700">練習日数</div>
        </div>

        {/* Current Streak */}
        <div className="card-container p-4 text-center">
          <FireIcon className="w-8 h-8 text-orange-500 mx-auto mb-2" />
          <div className="text-2xl font-bold text-amber-900">{stats.currentStreak}</div>
          <div className="text-sm text-amber-700">連続日数</div>
        </div>

        {/* Average Score */}
        <div className="card-container p-4 text-center">
          <ChartBarIcon className="w-8 h-8 text-teal-600 mx-auto mb-2" />
          <div className="text-2xl font-bold text-amber-900">{stats.averageScore}</div>
          <div className="text-sm text-amber-700">平均点</div>
        </div>

        {/* Achievement */}
        <div className="card-container p-4 text-center">
          <TrophyIcon className="w-8 h-8 text-yellow-500 mx-auto mb-2" />
          <div className="text-2xl font-bold text-amber-900">{stats.longestStreak}</div>
          <div className="text-sm text-amber-700">最長連続</div>
        </div>
      </div>

      {/* Recent Scores */}
      <div className="card-container p-6">
        <h2 className="text-lg font-semibold text-amber-900 mb-4">最近の成績</h2>
        
        {stats.recentScores.length > 0 ? (
          <div className="space-y-3">
            {stats.recentScores.reverse().map((entry, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-amber-50 rounded-lg border border-amber-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-amber-200 rounded-full flex items-center justify-center text-amber-800 font-semibold">
                    {entry.day}
                  </div>
                  <div>
                    <div className="font-medium text-amber-900">Day {entry.day}</div>
                    <div className="text-sm text-amber-700">{entry.date}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xl font-bold text-amber-900">{entry.score}点</div>
                  <div className="text-sm text-amber-700">
                    {entry.score >= 80 ? '優秀' : entry.score >= 60 ? '良好' : '要改善'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <div className="text-4xl mb-4">📝</div>
            <p className="text-amber-700">まだ練習記録がありません</p>
            <p className="text-sm text-amber-600 mt-1">今日から練習を始めましょう！</p>
          </div>
        )}
      </div>

      {/* Motivational Message */}
      <div className="card-container p-6 bg-gradient-to-r from-teal-50 to-cyan-50 border-2 border-teal-200">
        <div className="text-center">
          <h3 className="text-lg font-semibold text-teal-800 mb-2">継続は力なり</h3>
          <p className="text-teal-700">
            {stats.totalDays === 0 
              ? '今日から英語発音の練習を始めましょう！'
              : stats.currentStreak > 0 
                ? `${stats.currentStreak}日連続で練習中です。素晴らしい継続力です！`
                : '練習を再開して、連続記録を作りましょう！'
            }
          </p>
        </div>
      </div>
    </div>
  )
}