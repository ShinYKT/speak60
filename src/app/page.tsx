'use client'

import { useState, useEffect } from 'react'
import ProgressTracker from '@/components/ProgressTracker'
import LessonModal from '@/components/LessonModal'
import UpgradeModal from '@/components/UpgradeModal'
// import AnonymousUserDebug from '@/components/AnonymousUserDebug' // デバッグパネル一時非表示中
import { AppState, Phrase, ScoringResult, UserProgress } from '@/types'
import { 
  getOrInitializeProgress, 
  getDailyPhrase, 
  markDayCompleted,
  getProgressStats,
  skipToDayNumber,
  resetProgressToStart,
  navigateToDay 
} from '@/lib/progressManager'
import { useSubscription } from '@/hooks/useSubscription'

export default function Home() {
  const [currentPhrase, setCurrentPhrase] = useState<Phrase | null>(null)
  const [userProgress, setUserProgress] = useState<UserProgress | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const { isActive: hasActiveSubscription, planType, canAttempt } = useSubscription()
  const [appState, setAppState] = useState<AppState>({
    todaysPhrase: null,
    recordingState: {
      isRecording: false,
      duration: 0
    },
    lastResult: null,
    userProgress: {
      // Default progress until loaded
      currentStreak: 0,
      totalDays: 0,
      stamps: [],
      lastAttemptDate: '',
      currentDay: 1,
      startDate: new Date().toISOString().split('T')[0],
      completedDays: [],
      streakCount: 0,
      totalPhrasesCompleted: 0,
    },
    isSubscribed: hasActiveSubscription,
    attemptsToday: 0,
    maxAttempts: hasActiveSubscription ? Infinity : 2
  })

  const [isLessonModalOpen, setIsLessonModalOpen] = useState(false)
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false)

  // Load today's phrase and progress on mount
  useEffect(() => {
    const loadDailyData = async () => {
      try {
        setIsLoading(true)
        
        // Get user progress
        const progress = getOrInitializeProgress()
        setUserProgress(progress)
        
        // Get today's phrase based on current day
        const dailyData = await getDailyPhrase()
        
        if (dailyData.phrase) {
          setCurrentPhrase(dailyData.phrase)
          setAppState(prev => ({
            ...prev,
            todaysPhrase: dailyData.phrase,
            userProgress: progress
          }))
        }
      } catch (error) {
        console.error('Failed to load daily data:', error)
      } finally {
        setIsLoading(false)
      }
    }
    
    loadDailyData()
  }, [])

  useEffect(() => {
    // Test Supabase connection in development
    if (process.env.NODE_ENV === 'development') {
      import('@/lib/test-connection').then(({ testSupabaseConnection }) => {
        testSupabaseConnection()
      })
    }
  }, [])

  const handleRecordingComplete = (audioBlob: Blob, audioUrl: string) => {
    setAppState(prev => ({
      ...prev,
      recordingState: {
        ...prev.recordingState,
        audioBlob,
        audioUrl
      }
    }))
  }

  const handleScoringComplete = (result: ScoringResult) => {
    // Update attempts
    const newAttemptsToday = appState.attemptsToday + 1
    
    // If score is good enough (e.g., >= 60), mark day as completed
    if (result.total >= 60 && userProgress) {
      const updatedProgress = markDayCompleted(userProgress.currentDay, result.total)
      setUserProgress(updatedProgress)
      
      setAppState(prev => ({
        ...prev,
        lastResult: result,
        attemptsToday: newAttemptsToday,
        userProgress: updatedProgress
      }))
    } else {
      setAppState(prev => ({
        ...prev,
        lastResult: result,
        attemptsToday: newAttemptsToday
      }))
    }
  }

  const handleRecordingStateChange = (isRecording: boolean, duration: number) => {
    setAppState(prev => ({
      ...prev,
      recordingState: {
        ...prev.recordingState,
        isRecording,
        duration
      }
    }))
  }

  const canRecord = canAttempt && appState.attemptsToday < appState.maxAttempts

  const handleStartLesson = () => {
    setIsLessonModalOpen(true)
  }

  const handleCloseLesson = () => {
    setIsLessonModalOpen(false)
  }

  const handleSkipDay = async (dayNumber: number) => {
    try {
      const updatedProgress = skipToDayNumber(dayNumber)
      setUserProgress(updatedProgress)
      
      // Refresh phrase for new day
      const dailyData = await getDailyPhrase()
      if (dailyData.phrase) {
        setCurrentPhrase(dailyData.phrase)
        setAppState(prev => ({
          ...prev,
          todaysPhrase: dailyData.phrase,
          userProgress: updatedProgress
        }))
      }
    } catch (error) {
      console.error('Failed to skip day:', error)
    }
  }

  const handleResetProgress = async () => {
    try {
      const resetProgress = resetProgressToStart()
      setUserProgress(resetProgress)
      
      // Refresh phrase for day 1
      const dailyData = await getDailyPhrase()
      if (dailyData.phrase) {
        setCurrentPhrase(dailyData.phrase)
        setAppState(prev => ({
          ...prev,
          todaysPhrase: dailyData.phrase,
          userProgress: resetProgress,
          attemptsToday: 0,
          lastResult: null
        }))
      }
    } catch (error) {
      console.error('Failed to reset progress:', error)
    }
  }

  const handleNavigateToDay = async (dayNumber: number) => {
    try {
      const updatedProgress = navigateToDay(dayNumber)
      setUserProgress(updatedProgress)
      
      // Refresh phrase for target day
      const dailyData = await getDailyPhrase(dayNumber)
      if (dailyData.phrase) {
        setCurrentPhrase(dailyData.phrase)
        setAppState(prev => ({
          ...prev,
          todaysPhrase: dailyData.phrase,
          userProgress: updatedProgress
        }))
      }
    } catch (error) {
      console.error('Failed to navigate to day:', error)
    }
  }

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        <div className="card-container p-8 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-600 mx-auto mb-4"></div>
          <p className="text-amber-700">Loading your daily lesson...</p>
        </div>
      </div>
    )
  }

  if (!userProgress) {
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        <div className="card-container p-8 text-center">
          <p className="text-red-600">Failed to load user progress. Please refresh the page.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      {/* Development Debug Panel - TEMPORARILY HIDDEN */}
      {/* 
        Anonymous User Debug Panel - コメントアウト中
        開発時のユーザー状態デバッグ用パネル
        匿名ユーザーID、フィンガープリント、試行回数、リセット機能等を提供
        必要時に以下のコメントを解除して再表示可能:
        
        {process.env.NODE_ENV === 'development' && (
          <AnonymousUserDebug />
        )}
      */}

      
      {/* Progress Tracker */}
      <ProgressTracker 
        progress={userProgress}
        attemptsToday={appState.attemptsToday}
        maxAttempts={appState.maxAttempts}
        onSkipDay={handleSkipDay}
        onResetProgress={handleResetProgress}
        onNavigateToDay={handleNavigateToDay}
      />

      {/* Navigation to Vocabulary - Hidden on mobile (footer nav handles this) */}
      <div className="card-container p-4 hidden md:block">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="font-semibold text-amber-900">英単語帳</h3>
            <p className="text-sm text-amber-700">基本的な英単語を音声付きで学習しよう</p>
          </div>
          <a 
            href="/vocabulary"
            className="px-4 py-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600 transition-colors"
          >
            英単語帳を開く
          </a>
        </div>
      </div>

      {/* Main Action Card */}
      <div className="card-container p-6 sm:p-8">
        <div className="text-center space-y-6">
          {/* Start lesson button */}
          {appState.isSubscribed ? (
            <div>
              <button
                onClick={handleStartLesson}
                disabled={!canRecord}
                className={`text-xl  p-6 ${canRecord ? 'primary-btn' : 'opacity-50 cursor-not-allowed primary-btn'}`}
              >
                🎤 今日のレッスンを始める
              </button>
              
              {!canRecord && (
                <p className="mt-3 text-amber-700 text-sm">
                  今日の練習回数に達しています
                </p>
              )}
            </div>
          ) : (
            <div className="p-6 bg-gradient-to-r from-amber-100 to-orange-100 border-2 border-orange-300 rounded-xl">
              <h3 className="text-xl font-semibold mb-2" style={{color: '#8B4513'}}>
                練習を続けるには購読が必要です
              </h3>
              <p className="text-amber-700 mb-4">
                月額100円で毎日の発音練習を続けましょう
              </p>
              <button 
                onClick={() => setIsUpgradeModalOpen(true)}
                className="primary-btn"
              >
                購読を開始
              </button>
            </div>
          )}

          {/* Quick stats */}
          {appState.lastResult && (
            <div className="bg-gradient-to-r from-teal-50 to-cyan-50 border-2 border-teal-200 rounded-xl p-4">
              <h4 className="font-semibold text-teal-800 mb-2">前回の結果</h4>
              <div className="text-2xl font-bold text-teal-700">
                {appState.lastResult.total}点
              </div>
              <p className="text-teal-600 text-sm">
                {appState.lastResult.total >= 80 ? '素晴らしい発音でした！' : 
                 appState.lastResult.total >= 60 ? '良い調子です！' : 
                 '継続が大切です！'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Lesson Modal */}
      {appState.todaysPhrase && (
        <LessonModal
          isOpen={isLessonModalOpen}
          onClose={handleCloseLesson}
          phrase={appState.todaysPhrase}
          onRecordingComplete={handleRecordingComplete}
          onRecordingStateChange={handleRecordingStateChange}
          onScoringComplete={handleScoringComplete}
          recordingState={appState.recordingState}
          lastResult={appState.lastResult}
          canRecord={canRecord}
          attemptsRemaining={appState.maxAttempts - appState.attemptsToday}
          onUpgradeClick={() => setIsUpgradeModalOpen(true)}
        />
      )}

      {/* Upgrade Modal */}
      <UpgradeModal
        isOpen={isUpgradeModalOpen}
        onClose={() => setIsUpgradeModalOpen(false)}
        trigger="manual"
      />
    </div>
  )
}