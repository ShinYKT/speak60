'use client'

import { UserProgress } from '@/types'
import { getDayInfo } from '@/lib/dayProgression'

interface ProgressTrackerProps {
  progress: UserProgress
  attemptsToday: number
  maxAttempts: number
  onSkipDay?: (dayNumber: number) => void
  onResetProgress?: () => void
  onNavigateToDay?: (dayNumber: number) => void
}

export default function ProgressTracker({ 
  progress, 
  attemptsToday, 
  maxAttempts,
  onSkipDay,
  onResetProgress,
  onNavigateToDay
}: ProgressTrackerProps) {
  const getStreakEmoji = (streak: number) => {
    if (streak >= 30) return '🏆'
    if (streak >= 14) return '🔥'
    if (streak >= 7) return '⭐'
    if (streak >= 3) return '🌟'
    if (streak >= 1) return '✨'
    return '🎯'
  }

  const getStreakMessage = (streak: number) => {
    if (streak >= 30) return '伝説の継続者！'
    if (streak >= 14) return '素晴らしい継続力！'
    if (streak >= 7) return '1週間達成！'
    if (streak >= 3) return '順調です！'
    if (streak >= 1) return 'スタート！'
    return '今日から始めましょう！'
  }

  // Generate week view for stamps (last 7 days)
  const weekStamps = progress.stamps.slice(-7)
  while (weekStamps.length < 7) {
    weekStamps.unshift(0) // Fill missing days with 0
  }

  const dayLabels = ['日', '月', '火', '水', '木', '金', '土']
  const today = new Date()
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(today)
    day.setDate(today.getDate() - (6 - i))
    return {
      label: dayLabels[day.getDay()],
      date: day.getDate(),
      hasStamp: weekStamps[i] === 1
    }
  })

  // Get day information
  const dayInfo = getDayInfo(progress.currentDay || 1)
  const progressPercentage = progress.completedDays ? 
    Math.round((progress.completedDays.length / 365) * 100) : 0

  return (
    <div className="space-y-3">
      {/* Day Progress Indicator */}
      <div className="card-container p-4 text-center">
        <div className="flex items-center justify-center gap-3 mb-3">
          <div className="text-2xl sm:text-3xl animate-gentle-bounce">
            📅
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-bold" style={{color: '#8B4513'}}>
              Day {progress.currentDay || 1} of 365
            </div>
            <p className="text-sm sm:text-base text-amber-700 font-medium">
              {dayInfo.description}
            </p>
          </div>
        </div>

        <div className="flex justify-center gap-4 sm:gap-8 text-xs sm:text-sm text-amber-700">
          <div className="text-center">
            <div className="font-bold text-sm sm:text-lg" style={{color: '#8B4513'}}>
              {progress.completedDays?.length || 0}
            </div>
            <div>完了した日数</div>
          </div>
          <div className="text-center">
            <div className="font-bold text-sm sm:text-lg" style={{color: '#8B4513'}}>
              {progressPercentage}%
            </div>
            <div>全体の進捗</div>
          </div>
          <div className="text-center">
            <div className="font-bold text-sm sm:text-lg" style={{color: '#8B4513'}}>
              {progress.streakCount || 0}
            </div>
            <div>連続学習日数</div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-4">
          <div className="w-full bg-amber-100 rounded-full h-4 shadow-inner">
            <div 
              className="bg-gradient-to-r from-teal-400 to-cyan-400 h-4 rounded-full transition-all duration-1000 shadow-sm flex items-center justify-end pr-2"
              style={{ width: `${progressPercentage}%` }}
            >
              <span className="text-xs text-white font-bold">
                {progressPercentage > 10 ? `${progressPercentage}%` : ''}
              </span>
            </div>
          </div>
          <div className="flex justify-between text-xs text-amber-700 mt-1">
            <span>Day 1</span>
            <span>Day 365</span>
          </div>
        </div>

        {/* Day Navigation Controls */}
        {(onNavigateToDay || onSkipDay || onResetProgress) && (
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {onNavigateToDay && (
              <>
                <button
                  onClick={() => onNavigateToDay(Math.max(1, (progress.currentDay || 1) - 1))}
                  disabled={progress.currentDay <= 1}
                  className={`text-xs px-3 py-2 rounded-lg transition-all ${
                    progress.currentDay <= 1
                      ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                      : 'bg-amber-200 hover:bg-amber-300 text-amber-800 border border-amber-400'
                  }`}
                >
                  ← 前の日
                </button>
                <button
                  onClick={() => onNavigateToDay(Math.min(365, (progress.currentDay || 1) + 1))}
                  disabled={progress.currentDay >= 365}
                  className={`text-xs px-3 py-2 rounded-lg transition-all ${
                    progress.currentDay >= 365
                      ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                      : 'bg-amber-200 hover:bg-amber-300 text-amber-800 border border-amber-400'
                  }`}
                >
                  次の日 →
                </button>
              </>
            )}
            {onSkipDay && (
              <button
                onClick={() => onSkipDay((progress.currentDay || 1) + 1)}
                disabled={progress.currentDay >= 365}
                className={`text-xs px-3 py-2 rounded-lg transition-all ${
                  progress.currentDay >= 365
                    ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                    : 'bg-orange-200 hover:bg-orange-300 text-orange-800 border border-orange-400'
                }`}
              >
                今日をスキップ
              </button>
            )}
            {onResetProgress && process.env.NODE_ENV === 'development' && (
              <button
                onClick={() => {
                  if (confirm('本当に進捗をリセットしますか？この操作は取り消せません。')) {
                    onResetProgress()
                  }
                }}
                className="text-xs px-3 py-2 rounded-lg bg-red-200 hover:bg-red-300 text-red-800 border border-red-400 transition-all"
              >
                リセット
              </button>
            )}
          </div>
        )}
      </div>

      {/* Streak Counter */}
      <div className="card-container p-4 text-center">
        <div className="flex items-center justify-center gap-3 mb-3">
          <div className="text-2xl sm:text-3xl animate-gentle-bounce">
            {getStreakEmoji(progress.currentStreak)}
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-bold" style={{color: '#8B4513'}}>
              {progress.currentStreak}日連続
            </div>
            <p className="text-sm sm:text-base text-amber-700 font-medium">
              {getStreakMessage(progress.currentStreak)}
            </p>
          </div>
        </div>

        <div className="flex justify-center gap-4 sm:gap-8 text-xs sm:text-sm text-amber-700">
          <div className="text-center">
            <div className="font-bold text-sm sm:text-lg" style={{color: '#8B4513'}}>
              {progress.totalDays}
            </div>
            <div>総練習日数</div>
          </div>
          <div className="text-center">
            <div className="font-bold text-sm sm:text-lg" style={{color: '#8B4513'}}>
              {attemptsToday}/{maxAttempts}
            </div>
            <div>今日の練習</div>
          </div>
        </div>
      </div>

      {/* Weekly Stamp Collection */}
      <div className="card-container p-4">
        <h3 className="text-center font-semibold mb-3 text-sm sm:text-base" style={{color: '#8B4513'}}>
          今週の練習記録
        </h3>
        
        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {weekDays.map((day, index) => (
            <div key={index} className="flex flex-col items-center">
              <div className="text-xs text-amber-700 mb-1 font-medium">
                {day.label}
              </div>
              <div className="text-xs text-amber-600 mb-1">
                {day.date}
              </div>
              <div className={`w-8 h-8 sm:w-12 sm:h-12 rounded-full flex items-center justify-center text-xs sm:text-sm font-bold shadow-md transition-all duration-300 border-2 ${
                day.hasStamp 
                  ? 'bg-gradient-to-br from-teal-400 to-cyan-500 border-teal-500 text-white' 
                  : 'bg-gradient-to-br from-yellow-100 to-amber-100 border-amber-200 text-amber-600'
              }`} style={{transform: `rotate(${day.hasStamp ? '5deg' : '0deg'})`}}>
                {day.hasStamp ? '✓' : '○'}
              </div>
            </div>
          ))}
        </div>

        {/* Progress bar for the week */}
        <div className="mt-4">
          <div className="flex justify-between text-xs text-amber-700 mb-1">
            <span>今週の進捗</span>
            <span>{weekStamps.filter(s => s === 1).length}/7日</span>
          </div>
          <div className="w-full bg-amber-100 rounded-full h-3 shadow-inner">
            <div 
              className="bg-gradient-to-r from-teal-400 to-cyan-400 h-3 rounded-full transition-all duration-1000 shadow-sm"
              style={{ width: `${(weekStamps.filter(s => s === 1).length / 7) * 100}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Achievement Badges */}
      <div className="grid grid-cols-3 gap-1 sm:gap-2 text-xs">
        <div className={`p-2 sm:p-3 rounded-xl text-center border-2 transition-all duration-300 shadow-md ${
          progress.currentStreak >= 3 
            ? 'bg-gradient-to-br from-yellow-100 to-amber-100 border-amber-300 text-amber-800' 
            : 'bg-gradient-to-br from-orange-50 to-yellow-50 border-orange-200 text-orange-400'
        }`} style={{transform: progress.currentStreak >= 3 ? 'rotate(-1deg)' : 'rotate(0deg)'}}>
          <div className="text-sm sm:text-lg mb-1">🌟</div>
          <div className="font-bold text-xs">3日継続</div>
          
        </div>

        <div className={`p-2 sm:p-3 rounded-xl text-center border-2 transition-all duration-300 shadow-md ${
          progress.currentStreak >= 7 
            ? 'bg-gradient-to-br from-amber-100 to-orange-100 border-orange-300 text-amber-800' 
            : 'bg-gradient-to-br from-orange-50 to-yellow-50 border-orange-200 text-orange-400'
        }`} style={{transform: progress.currentStreak >= 7 ? 'rotate(1deg)' : 'rotate(0deg)'}}>
          <div className="text-sm sm:text-lg mb-1">⭐</div>
          <div className="font-bold text-xs">1週間継続</div>
        </div>

        <div className={`p-2 sm:p-3 rounded-xl text-center border-2 transition-all duration-300 shadow-md ${
          progress.currentStreak >= 30 
            ? 'bg-gradient-to-br from-orange-100 to-red-100 border-red-300 text-red-800' 
            : 'bg-gradient-to-br from-orange-50 to-yellow-50 border-orange-200 text-orange-400'
        }`} style={{transform: progress.currentStreak >= 30 ? 'rotate(-2deg)' : 'rotate(0deg)'}}>
          <div className="text-sm sm:text-lg mb-1">🏆</div>
          <div className="font-bold text-xs">1ヶ月継続</div>
        </div>
      </div>

      {/* Motivational message */}
      {progress.currentStreak === 0 && (
        <div className="text-center p-4 bg-gradient-to-r from-yellow-50 to-amber-50 border-2 border-amber-200 rounded-xl shadow-md">
          <p className="text-amber-800 text-sm">
            🎯 今日から始めましょう！毎日少しずつの積み重ねが大切です。
          </p>
        </div>
      )}

      {progress.currentStreak >= 1 && progress.currentStreak < 3 && (
        <div className="text-center p-4 bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-orange-200 rounded-xl shadow-md">
          <p className="text-amber-800 text-sm">
            ✨ 良いスタートです！継続は力なり。明日も頑張りましょう！
          </p>
        </div>
      )}

      {progress.currentStreak >= 3 && progress.currentStreak < 7 && (
        <div className="text-center p-4 bg-gradient-to-r from-orange-50 to-yellow-50 border-2 border-amber-300 rounded-xl shadow-md">
          <p className="text-amber-800 text-sm">
            🌟 素晴らしい継続力！1週間達成まであと{7 - progress.currentStreak}日です！
          </p>
        </div>
      )}

      {progress.currentStreak >= 7 && (
        <div className="text-center p-4 bg-gradient-to-r from-amber-100 to-orange-100 border-2 border-orange-300 rounded-xl shadow-md">
          <p className="text-amber-900 text-sm font-medium">
            🔥 驚異的な継続力！この調子で英語力をさらに向上させましょう！
          </p>
        </div>
      )}
    </div>
  )
}