'use client'

import { useState, useEffect } from 'react'
import ProgressTracker from '@/components/ProgressTracker'
import LessonModal from '@/components/LessonModal'
import UpgradeModal from '@/components/UpgradeModal'
import { AppState, Phrase, ScoringResult, UserProgress } from '@/types'
import { 
  getOrInitializeProgress, 
  getDailyPhrase, 
  markDayCompleted,
  skipToDayNumber, 
  resetProgressToStart, 
  navigateToDay 
} from '@/lib/progressManager'
import { useAppContext } from '@/contexts/AppContext' // Use the new context hook

function AppLoading() {
  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <div className="card-container p-8 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-600 mx-auto mb-4"></div>
        <p className="text-amber-700">あなたの学習データを読み込んでいます...</p>
      </div>
    </div>
  )
}

export default function PracticePage() {
  const { isLoading: isAuthLoading, isAuthenticated, subscription } = useAppContext()
  
  const [userProgress, setUserProgress] = useState<UserProgress | null>(null)
  const [isDataLoading, setIsDataLoading] = useState(true)
  const [appState, setAppState] = useState<AppState | null>(null)
  const [isLessonModalOpen, setIsLessonModalOpen] = useState(false)
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false)

  useEffect(() => {
    // 未ログインならデータ読み込みは行わず、ローディングを停止
    if (!isAuthenticated) {
      setIsDataLoading(false)
      return
    }

    const loadDailyData = async () => {
      setIsDataLoading(true)
      try {
        const progress = getOrInitializeProgress()
        setUserProgress(progress)
        
        const dailyData = await getDailyPhrase()
        
        setAppState({
          todaysPhrase: dailyData.phrase,
          recordingState: { isRecording: false, duration: 0 },
          lastResult: null,
          userProgress: progress,
          isSubscribed: subscription.isActive,
          attemptsToday: 0, // This should be loaded from DB in a real scenario
          maxAttempts: subscription.isActive ? Infinity : 2,
        })
      } catch (error) {
        console.error('Failed to load daily data:', error)
      } finally {
        setIsDataLoading(false)
      }
    }
    
    loadDailyData()
  }, [isAuthenticated, subscription.isActive])

  const handleScoringComplete = (result: ScoringResult) => {
    if (!appState || !userProgress) return
    const newAttemptsToday = appState.attemptsToday + 1
    if (result.total >= 60) {
      const updatedProgress = markDayCompleted(userProgress.currentDay, result.total)
      setUserProgress(updatedProgress)
      setAppState(prev => prev ? ({ ...prev, lastResult: result, attemptsToday: newAttemptsToday, userProgress: updatedProgress }) : null)
    } else {
      setAppState(prev => prev ? ({ ...prev, lastResult: result, attemptsToday: newAttemptsToday }) : null)
    }
  }

  if (isAuthLoading || isDataLoading) {
    return <AppLoading />
  }

  if (!isAuthenticated || !appState || !userProgress) {
    // This should ideally not be reached due to middleware and loading states.
    // It's a fallback.
    return (
       <div className="max-w-4xl mx-auto space-y-4">
        <div className="card-container p-8 text-center">
          <p className="text-red-600">データの読み込みに失敗しました。ページを再読み込みしてください。</p>
        </div>
      </div>
    )
  }

  const canRecord = appState.attemptsToday < appState.maxAttempts

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <ProgressTracker 
        progress={userProgress}
        attemptsToday={appState.attemptsToday}
        maxAttempts={appState.maxAttempts}
        onNavigateToDay={async (day) => {
          const p = navigateToDay(day); setUserProgress(p);
          const d = await getDailyPhrase(day);
          setAppState(s => s ? ({...s, todaysPhrase: d.phrase, userProgress: p}) : null);
        }}
      />

      <div className="card-container p-6 sm:p-8">
        <div className="text-center space-y-6">
          {subscription.isActive ? (
            <div>
              <button
                onClick={() => setIsLessonModalOpen(true)}
                disabled={!canRecord}
                className={`text-xl p-6 ${canRecord ? 'primary-btn' : 'opacity-50 cursor-not-allowed primary-btn'}`}
              >
                🎤 今日のレッスンを始める
              </button>
              {!canRecord && <p className="mt-3 text-amber-700 text-sm">今日の練習回数に達しています</p>}
            </div>
          ) : (
            <div className="p-6 bg-gradient-to-r from-amber-100 to-orange-100 border-2 border-orange-300 rounded-xl">
              <h3 className="text-xl font-semibold mb-2" style={{color: '#8B4513'}}>練習を続けるには購読が必要です</h3>
              <p className="text-amber-700 mb-4">月額100円で毎日の発音練習を続けましょう</p>
              <button onClick={() => setIsUpgradeModalOpen(true)} className="primary-btn">購読を開始</button>
            </div>
          )}

          {appState.lastResult && (
            <div className="bg-gradient-to-r from-teal-50 to-cyan-50 border-2 border-teal-200 rounded-xl p-4">
              <h4 className="font-semibold text-teal-800 mb-2">前回の結果</h4>
              <div className="text-2xl font-bold text-teal-700">{appState.lastResult.total}点</div>
              <p className="text-teal-600 text-sm">
                {appState.lastResult.total >= 80 ? '素晴らしい！' : '良い調子です！'}
              </p>
            </div>
          )}
        </div>
      </div>

      {appState.todaysPhrase && (
        <LessonModal
          isOpen={isLessonModalOpen}
          onClose={() => setIsLessonModalOpen(false)}
          phrase={appState.todaysPhrase}
          onRecordingComplete={(blob, url) => setAppState(s => s ? ({...s, recordingState: {...s.recordingState, audioBlob: blob, audioUrl: url}}) : null)}
          onRecordingStateChange={(isRec, dur) => setAppState(s => s ? ({...s, recordingState: {...s.recordingState, isRecording: isRec, duration: dur}}): null)}
          onScoringComplete={handleScoringComplete}
          recordingState={appState.recordingState}
          lastResult={appState.lastResult}
          canRecord={canRecord}
          attemptsRemaining={appState.maxAttempts - appState.attemptsToday}
          onUpgradeClick={() => setIsUpgradeModalOpen(true)}
        />
      )}

      <UpgradeModal isOpen={isUpgradeModalOpen} onClose={() => setIsUpgradeModalOpen(false)} trigger="manual" />
    </div>
  )
}
