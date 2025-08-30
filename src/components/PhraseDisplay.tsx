'use client'

import { useState, useRef, useEffect } from 'react'
import { Phrase } from '@/types'
import { playAudio, preloadAudio, supportsOpus } from '@/lib/audio'

interface PhraseDisplayProps {
  phrase: Phrase
}

export default function PhraseDisplay({ phrase }: PhraseDisplayProps) {
  const [isPlaying, setIsPlaying] = useState(false)
  const [audioReady, setAudioReady] = useState(false)
  const [audioError, setAudioError] = useState(false)
  const audioRef = useRef<HTMLAudioElement>(null)

  // Preload audio when component mounts
  useEffect(() => {
    if (phrase.audioUrl && audioRef.current) {
      setAudioError(false)
      setAudioReady(false)
      
      // Check browser support
      if (typeof window !== 'undefined' && !supportsOpus()) {
        console.warn('Browser may not support Opus audio format')
      }
      
      // Preload audio
      const audio = audioRef.current
      audio.load() // Start loading
    }
  }, [phrase.audioUrl])

  const handlePlayReference = async () => {
    if (!audioRef.current || !audioReady) return

    try {
      setIsPlaying(true)
      await playAudio(audioRef.current)
    } catch (error) {
      console.error('Audio play error:', error)
      setIsPlaying(false)
      setAudioError(true)
    }
  }

  const handleAudioEnded = () => {
    setIsPlaying(false)
  }

  const handleAudioError = () => {
    setIsPlaying(false)
    setAudioError(true)
    console.error('Audio loading error for:', phrase.audioUrl)
  }

  const handleCanPlay = () => {
    setAudioReady(true)
    setAudioError(false)
  }

  return (
    <div className="space-y-4">
      {/* Day indicator */}
      <div className="text-center">
        <div className="inline-block bg-gradient-to-r from-amber-200 to-orange-200 text-amber-800 px-3 py-1 sm:px-4 sm:py-2 rounded-full border-2 border-amber-300 shadow-md" style={{transform: 'rotate(-1deg)'}}>
          <span className="font-bold text-xs sm:text-sm">
            Day {phrase.dayIndex}
          </span>
        </div>
      </div>

      {/* Main phrase card */}
      <div className="phrase-card">
        {/* English phrase */}
        <div className="text-center mb-4 sm:mb-6">
          <h2 className="text-lg sm:text-2xl lg:text-3xl font-bold mb-3 sm:mb-4 leading-relaxed" style={{color: '#8B4513'}}>
            "{phrase.text}"
          </h2>
          
          {/* Play button */}
          <button
            onClick={handlePlayReference}
            disabled={isPlaying || !audioReady}
            className={`secondary-btn transition-all duration-200 ${
              isPlaying || !audioReady
                ? 'opacity-50 cursor-not-allowed' 
                : 'hover:scale-105'
            }`}
          >
            {isPlaying ? (
              <span className="flex items-center gap-2">
                <div className="w-2 h-2 bg-amber-600 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-amber-600 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                <div className="w-2 h-2 bg-amber-600 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                <span className="ml-2">聞いています...</span>
              </span>
            ) : audioError ? (
              <span className="flex items-center gap-2 text-red-600">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                音声エラー
              </span>
            ) : !audioReady ? (
              <span className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-amber-300 border-t-amber-600 rounded-full animate-spin"></div>
                読み込み中...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                </svg>
                見本を聞く
              </span>
            )}
          </button>

          {/* Hidden audio element */}
          <audio
            ref={audioRef}
            src={phrase.audioUrl}
            onEnded={handleAudioEnded}
            onError={handleAudioError}
            onCanPlay={handleCanPlay}
            preload="auto"
          />
        </div>

        {/* Divider */}
        <div className="flex justify-center mb-6">
          <div className="w-24 h-1 bg-gradient-to-r from-transparent via-amber-400 to-transparent rounded-full"></div>
        </div>

        {/* Japanese translation */}
        <div className="text-center mb-4 sm:mb-6">
          <p className="text-base sm:text-lg lg:text-xl text-amber-800 font-medium">
            {phrase.japanese}
          </p>
        </div>

        {/* Pronunciation guide */}
        <div className="text-center mb-4">
          <div className="inline-block bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-3 shadow-sm">
            <h4 className="text-sm font-semibold text-blue-800 mb-1">発音記号</h4>
            <p className="text-blue-700 font-mono text-sm">
              {phrase.pronunciation}
            </p>
          </div>
        </div>

        {/* Pronunciation tips */}
        <div className="bg-gradient-to-r from-teal-50 to-cyan-50 border-l-4 border-teal-500 p-4 rounded-r-lg shadow-inner">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 mt-1">
              <div className="w-6 h-6 bg-gradient-to-r from-teal-400 to-cyan-400 rounded-full flex items-center justify-center shadow-sm">
                <span className="text-white text-sm font-bold">💡</span>
              </div>
            </div>
            <div>
              <h4 className="font-semibold mb-1 text-teal-900">
                発音のコツ
              </h4>
              <p className="text-teal-800 text-sm leading-relaxed">
                {phrase.tips}
              </p>
            </div>
          </div>
        </div>

        {/* Learning hint */}
        <div className="mt-4 text-center">
          <div className="inline-block bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-200 rounded-lg p-3 shadow-sm">
            <p className="text-amber-800 text-sm">
              💭 {phrase.hint}
            </p>
          </div>
        </div>

        {/* Target information */}
        <div className="mt-4 flex flex-wrap gap-2 justify-center">
          {phrase.targets.map((target, index) => (
            <span
              key={index}
              className="inline-block bg-gradient-to-r from-orange-100 to-yellow-100 text-amber-800 px-3 py-1 rounded-full text-xs font-medium border border-orange-200 shadow-sm"
              style={{transform: `rotate(${(index % 2) ? '0.5deg' : '-0.5deg'})`}}
            >
              {target}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}