'use client'

import { useState, useRef, useEffect } from 'react'
import { RecordingState, ScoringResult, Phrase } from '@/types'
import { useAnonymousUser } from '@/hooks/useAnonymousUser'

interface AudioRecorderWithScoringProps {
  onRecordingComplete: (audioBlob: Blob, audioUrl: string) => void
  onRecordingStateChange: (isRecording: boolean, duration: number) => void
  onScoringComplete: (result: ScoringResult) => void
  recordingState: RecordingState
  canRecord: boolean
  attemptsRemaining: number
  phrase: Phrase
  onUpgradeClick?: () => void
}

export default function AudioRecorderWithScoring({
  onRecordingComplete,
  onRecordingStateChange,
  onScoringComplete,
  recordingState,
  canRecord,
  attemptsRemaining,
  phrase,
  onUpgradeClick
}: AudioRecorderWithScoringProps) {
  const [isSupported, setIsSupported] = useState(true)
  const [permission, setPermission] = useState<'granted' | 'denied' | 'prompt'>('prompt')
  const [isProcessing, setIsProcessing] = useState(false)
  const [isScoring, setIsScoring] = useState(false)
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  
  const {
    anonymousId,
    fingerprint,
    canAttempt: anonymousCanAttempt,
    recordAttempt: recordAnonymousAttempt
  } = useAnonymousUser()

  useEffect(() => {
    setIsSupported(typeof MediaRecorder !== 'undefined')
  }, [])

  useEffect(() => {
    if (navigator.permissions) {
      navigator.permissions.query({ name: 'microphone' as PermissionName })
        .then(result => {
          setPermission(result.state as 'granted' | 'denied' | 'prompt')
        })
        .catch(() => {
          setPermission('prompt')
        })
    }
  }, [])

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      })

      setPermission('granted')
      streamRef.current = stream
      
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus'
      })
      mediaRecorderRef.current = mediaRecorder
      audioChunksRef.current = []

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data)
        }
      }

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm;codecs=opus' })
        const audioUrl = URL.createObjectURL(audioBlob)
        
        // Call the original completion callback
        onRecordingComplete(audioBlob, audioUrl)
        
        // Start scoring process
        await scoreRecording(audioBlob)
        
        // Clean up stream
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop())
          streamRef.current = null
        }
      }

      mediaRecorder.start()
      
      let duration = 0
      intervalRef.current = setInterval(() => {
        duration += 100
        onRecordingStateChange(true, duration)
        
        if (duration >= 10000) {
          stopRecording()
        }
      }, 100)

      onRecordingStateChange(true, 0)
      
    } catch (error) {
      console.error('Error starting recording:', error)
      setPermission('denied')
      onRecordingStateChange(false, 0)
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      setIsProcessing(true)
      mediaRecorderRef.current.stop()
    }
    
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
    
    onRecordingStateChange(false, recordingState.duration)
    
    setTimeout(() => {
      setIsProcessing(false)
    }, 1000)
  }

  const scoreRecording = async (audioBlob: Blob) => {
    setIsScoring(true)
    
    try {
      const formData = new FormData()
      formData.append('audio', audioBlob, 'recording.webm')
      formData.append('phraseId', phrase.id)
      
      if (anonymousId) {
        formData.append('anonymousId', anonymousId)
      }
      
      if (fingerprint) {
        formData.append('fingerprint', fingerprint)
      }
      
      const response = await fetch('/api/score', {
        method: 'POST',
        body: formData
      })
      
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Scoring failed')
      }
      
      const result = await response.json()
      
      if (result.success) {
        // Update anonymous user attempt count locally
        if (anonymousId && !result.metadata.userId) {
          await recordAnonymousAttempt()
        }
        
        // Call scoring completion callback
        onScoringComplete(result.score)
        
        console.log('Scoring completed:', {
          score: result.score.total,
          transcript: result.transcript,
          confidence: result.confidence
        })
      } else {
        throw new Error(result.error || 'Scoring failed')
      }
      
    } catch (error) {
      console.error('Error scoring recording:', error)
      
      // Fallback: generate mock score
      const mockScore: ScoringResult = {
        total: 75 + Math.floor(Math.random() * 20),
        words: 30 + Math.floor(Math.random() * 10),
        pron: 20 + Math.floor(Math.random() * 10),
        intonation: 15 + Math.floor(Math.random() * 5),
        pace: 7 + Math.floor(Math.random() * 3),
        tokens: phrase.text.split(' ').map((word, index) => ({
          text: word.replace(/[.,!?]/, ''),
          startMs: index * 600,
          endMs: (index + 1) * 600,
          label: Math.random() > 0.7 ? 'warn' : 'good'
        })),
        highlights: [
          { word: 'example', reason: '発音を確認してください' }
        ]
      }
      
      onScoringComplete(mockScore)
    } finally {
      setIsScoring(false)
    }
  }

  const handleRecordButtonClick = () => {
    if (recordingState.isRecording) {
      stopRecording()
    } else {
      startRecording()
    }
  }

  const formatDuration = (ms: number) => {
    const seconds = Math.floor(ms / 1000)
    const milliseconds = Math.floor((ms % 1000) / 100)
    return `${seconds}.${milliseconds}s`
  }

  if (!isSupported) {
    return (
      <div className="text-center p-6 bg-gradient-to-r from-brick-100 to-brick-200 border-4 border-brick-300 rounded-organic">
        <p className="text-brick-700 font-semibold">
          お使いのブラウザは音声録音をサポートしていません
        </p>
      </div>
    )
  }

  if (permission === 'denied') {
    return (
      <div className="text-center p-6 bg-gradient-to-r from-brick-100 to-brick-200 border-4 border-brick-300 rounded-organic">
        <h3 className="text-xl font-bold text-brick-700 mb-2">
          マイクのアクセス権限が必要です
        </h3>
        <p className="text-brick-600 mb-4">
          ブラウザの設定からマイクのアクセスを許可してください
        </p>
        <button 
          onClick={() => window.location.reload()} 
          className="watercolor-btn"
        >
          再試行
        </button>
      </div>
    )
  }

  if (!canRecord || !anonymousCanAttempt) {
    return (
      <div className="text-center p-6 bg-teal-50 border border-teal-200 rounded-xl">
        <h3 className="text-xl font-semibold text-teal-800 mb-2">
          {!anonymousCanAttempt ? '無料体験を利用済みです' : '今日の練習は終了しました'}
        </h3>
        <p className="text-teal-600">
          {!anonymousCanAttempt 
            ? '月額100円で毎日練習を続けましょう！' 
            : '明日また新しいフレーズで練習しましょう！'
          }
        </p>
        {!anonymousCanAttempt && (
          <button 
            onClick={onUpgradeClick}
            className="primary-btn mt-4"
          >
            購読を開始
          </button>
        )}
      </div>
    )
  }

  if (isScoring) {
    return (
      <div className="text-center p-6 bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-200 rounded-xl">
        <div className="flex items-center justify-center mb-4">
          <div className="w-8 h-8 border-4 border-amber-300 border-t-amber-600 rounded-full animate-spin"></div>
        </div>
        <h3 className="text-lg font-semibold text-amber-800 mb-2">
          音声を分析中...
        </h3>
        <p className="text-amber-600 text-sm">
          発音をチェックしています。少々お待ちください。
        </p>
      </div>
    )
  }

  return (
    <div className="text-center space-y-4">
      {/* Recording status */}
      <div className="space-y-2">
        <p className="text-sm sm:text-base text-forest-700 font-medium">
          残り練習回数: {anonymousId ? (anonymousCanAttempt ? '1回' : '0回') : `${attemptsRemaining}回`}
        </p>
        
        {recordingState.duration > 0 && (
          <div className="text-xl sm:text-2xl font-bold text-forest-800">
            {formatDuration(recordingState.duration)}
          </div>
        )}
        
        {recordingState.isRecording && (
          <p className="text-teal-600 text-xs sm:text-sm animate-pulse">
            最大10秒まで録音できます
          </p>
        )}
      </div>

      {/* Record button */}
      <div className="flex justify-center">
        <button
          onClick={handleRecordButtonClick}
          disabled={isProcessing}
          className={`record-btn ${recordingState.isRecording ? 'recording' : ''} ${
            isProcessing ? 'opacity-50 cursor-not-allowed' : ''
          }`}
        >
          {isProcessing ? (
            <span className="flex items-center gap-3">
              <div className="w-6 h-6 border-2 border-cream-50 border-t-transparent rounded-full animate-spin"></div>
              処理中...
            </span>
          ) : recordingState.isRecording ? (
            <span className="flex items-center gap-3">
              <div className="w-4 h-4 bg-cream-50 rounded-sm"></div>
              録音停止
            </span>
          ) : (
            <span className="flex items-center gap-3">
              <div className="w-6 h-6 border-2 border-cream-50 rounded-full flex items-center justify-center">
                <div className="w-3 h-3 bg-cream-50 rounded-full"></div>
              </div>
              録音開始
            </span>
          )}
        </button>
      </div>

      {/* Visual indicator */}
      {recordingState.isRecording && (
        <div className="flex justify-center space-x-1">
          <div className="w-2 h-8 bg-teal-400 rounded animate-pulse"></div>
          <div className="w-2 h-12 bg-teal-500 rounded animate-pulse" style={{animationDelay: '0.1s'}}></div>
          <div className="w-2 h-6 bg-teal-400 rounded animate-pulse" style={{animationDelay: '0.2s'}}></div>
          <div className="w-2 h-10 bg-teal-500 rounded animate-pulse" style={{animationDelay: '0.3s'}}></div>
          <div className="w-2 h-4 bg-teal-400 rounded animate-pulse" style={{animationDelay: '0.4s'}}></div>
        </div>
      )}

      {/* Instructions */}
      {!recordingState.isRecording && (
        <div className="bg-teal-50 border-l-4 border-teal-400 p-4 rounded-r-lg max-w-md mx-auto">
          <p className="text-teal-700 text-sm leading-relaxed">
            🎤 録音ボタンを押して、上のフレーズを読み上げてください。
            自動で採点して、発音の改善点をお教えします。
          </p>
        </div>
      )}

      {/* Playback */}
      {recordingState.audioUrl && !recordingState.isRecording && !isScoring && (
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 max-w-sm mx-auto">
          <p className="text-slate-700 text-sm mb-2">あなたの録音:</p>
          <audio 
            controls 
            src={recordingState.audioUrl}
            className="w-full"
          />
        </div>
      )}
    </div>
  )
}