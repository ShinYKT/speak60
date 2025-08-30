'use client'

import { useState, useEffect } from 'react'
import PhraseDisplay from './PhraseDisplay'
import AudioRecorderWithScoring from './AudioRecorderWithScoring'
import ScoringResults from './ScoringResults'
import { Phrase, RecordingState, ScoringResult } from '@/types'

interface LessonModalProps {
  isOpen: boolean
  onClose: () => void
  phrase: Phrase
  onRecordingComplete: (audioBlob: Blob, audioUrl: string) => void
  onRecordingStateChange: (isRecording: boolean, duration: number) => void
  onScoringComplete: (result: ScoringResult) => void
  recordingState: RecordingState
  lastResult: ScoringResult | null
  canRecord: boolean
  attemptsRemaining: number
  onUpgradeClick?: () => void
}

export default function LessonModal({
  isOpen,
  onClose,
  phrase,
  onRecordingComplete,
  onRecordingStateChange,
  onScoringComplete,
  recordingState,
  lastResult,
  canRecord,
  attemptsRemaining,
  onUpgradeClick
}: LessonModalProps) {
  const [currentStep, setCurrentStep] = useState<'recording' | 'results'>('recording')

  // Reset step when modal opens - start directly at recording
  useEffect(() => {
    if (isOpen) {
      setCurrentStep('recording')
    }
  }, [isOpen])

  // Auto-advance to results when scoring is complete
  useEffect(() => {
    if (lastResult && currentStep === 'recording') {
      setCurrentStep('results')
    }
  }, [lastResult, currentStep])


  const handleRecordingComplete = (audioBlob: Blob, audioUrl: string) => {
    onRecordingComplete(audioBlob, audioUrl)
    // Stay on recording step until results come back
  }

  const handleTryAgain = () => {
    setCurrentStep('recording')
  }

  const handleFinishLesson = () => {
    onClose()
  }

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:block"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="fixed inset-0 z-50 lg:inset-4 lg:max-w-4xl lg:max-h-[90vh] lg:mx-auto lg:my-auto lg:rounded-2xl overflow-hidden">
        <div className="h-full bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 lg:rounded-2xl lg:shadow-2xl">
          {/* Header */}
          <header className="bg-gradient-to-r from-amber-100 to-orange-100 border-b-2 border-amber-200 p-4 flex items-center justify-between sticky top-0 z-10">
            <div className="flex items-center gap-3">
              <button
                onClick={onClose}
                className="lg:hidden p-2 rounded-full bg-amber-200 text-amber-800 hover:bg-amber-300 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
              <h2 className="text-lg font-bold" style={{color: '#8B4513'}}>
                今日のレッスン
              </h2>
            </div>
            
            {/* Desktop close button */}
            <button
              onClick={onClose}
              className="hidden lg:block p-2 rounded-full bg-amber-200 text-amber-800 hover:bg-amber-300 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </header>

          {/* Progress Steps */}
          <div className="px-4 py-3 bg-gradient-to-r from-yellow-50 to-amber-50 border-b border-amber-200">
            <div className="flex items-center justify-center gap-2">
              <div className={`w-3 h-3 rounded-full transition-colors ${
                currentStep === 'recording' ? 'bg-amber-500' : 
                currentStep === 'results' ? 'bg-amber-300' : 'bg-amber-200'
              }`} />
              <div className={`w-8 h-1 transition-colors ${
                currentStep === 'results' ? 'bg-amber-300' : 'bg-amber-200'
              }`} />
              <div className={`w-3 h-3 rounded-full transition-colors ${
                currentStep === 'results' ? 'bg-amber-500' : 'bg-amber-200'
              }`} />
            </div>
            <div className="flex justify-between mt-2 text-xs text-amber-700">
              <span>録音</span>
              <span>結果</span>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-4">
            {currentStep === 'recording' && (
              <div className="space-y-6 max-w-2xl mx-auto">
                {/* Phrase Display */}
                <PhraseDisplay phrase={phrase} />
                
                <AudioRecorderWithScoring
                  onRecordingComplete={handleRecordingComplete}
                  onRecordingStateChange={onRecordingStateChange}
                  onScoringComplete={onScoringComplete}
                  recordingState={recordingState}
                  canRecord={canRecord}
                  attemptsRemaining={attemptsRemaining}
                  phrase={phrase}
                  onUpgradeClick={onUpgradeClick}
                />

                <div className="text-center pt-4">
                  <button
                    onClick={onClose}
                    className="secondary-btn"
                  >
                    ← 戻る
                  </button>
                </div>
              </div>
            )}

            {currentStep === 'results' && lastResult && (
              <div className="space-y-6 max-w-2xl mx-auto">
                <ScoringResults result={lastResult} phrase={phrase} />
                
                <div className="flex gap-3 justify-center pt-4">
                  {attemptsRemaining > 0 && (
                    <button
                      onClick={handleTryAgain}
                      className="secondary-btn"
                    >
                      🔄 もう一度
                    </button>
                  )}
                  <button
                    onClick={handleFinishLesson}
                    className="primary-btn"
                  >
                    ✅ 完了
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}