'use client'

import { ScoringResult, Phrase } from '@/types'

interface ScoringResultsProps {
  result: ScoringResult
  phrase: Phrase
}

export default function ScoringResults({ result, phrase }: ScoringResultsProps) {
  const getScoreLevel = (score: number) => {
    if (score >= 80) return 'excellent'
    if (score >= 60) return 'good'
    return 'needs-work'
  }

  const getScoreMessage = (score: number) => {
    if (score >= 90) return { message: '素晴らしい発音です！', emoji: '🌟' }
    if (score >= 80) return { message: 'とても良い発音です！', emoji: '⭐' }
    if (score >= 70) return { message: '良い発音です！', emoji: '👍' }
    if (score >= 60) return { message: 'もう少し頑張りましょう', emoji: '💪' }
    return { message: '練習を続けましょう', emoji: '🎯' }
  }

  const getWordClassName = (label: string) => {
    switch (label) {
      case 'good': return 'word-perfect'
      case 'warn': return 'word-warning'
      case 'bad': return 'word-error'
      default: return 'word-good'
    }
  }

  const scoreLevel = getScoreLevel(result.total)
  const { message, emoji } = getScoreMessage(result.total)

  return (
    <div className="space-y-6">
      {/* Total Score */}
      <div className={`text-center p-4 sm:p-6 rounded-xl border ${
        scoreLevel === 'excellent' 
          ? 'bg-teal-50 border-teal-200' 
          : scoreLevel === 'good'
          ? 'bg-cyan-50 border-cyan-200'
          : 'bg-orange-50 border-orange-200'
      }`}>
        <div className="text-4xl sm:text-5xl lg:text-6xl mb-2">{emoji}</div>
        <div className={`text-2xl sm:text-3xl lg:text-4xl font-bold mb-2 ${
          scoreLevel === 'excellent' ? 'text-teal-700' :
          scoreLevel === 'good' ? 'text-cyan-700' : 'text-orange-700'
        }`}>
          {result.total}点
        </div>
        <p className={`text-sm sm:text-base lg:text-lg font-medium ${
          scoreLevel === 'excellent' ? 'text-teal-600' :
          scoreLevel === 'good' ? 'text-cyan-600' : 'text-orange-600'
        }`}>
          {message}
        </p>
      </div>

      {/* Colored Subtitles */}
      <div className="card-container p-4 sm:p-6">
        <h3 className="text-lg sm:text-xl font-semibold text-slate-800 mb-3 sm:mb-4 text-center">
          あなたの発音分析
        </h3>
        
        <div className="text-center text-base sm:text-lg lg:text-xl leading-relaxed mb-4 sm:mb-6">
          {result.tokens.map((token, index) => (
            <span
              key={index}
              className={`${getWordClassName(token.label)} mx-1 py-1 px-2 rounded transition-all duration-300 hover:scale-105`}
            >
              {token.text}
            </span>
          ))}
        </div>

        {/* Legend */}
        <div className="flex justify-center gap-2 sm:gap-4 text-xs sm:text-sm mb-4 sm:mb-6 flex-wrap">
          <div className="flex items-center gap-1 sm:gap-2">
            <div className="w-3 h-3 sm:w-4 sm:h-4 bg-teal-100 border border-teal-300 rounded"></div>
            <span className="text-teal-700">完璧</span>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <div className="w-3 h-3 sm:w-4 sm:h-4 bg-cyan-100 border border-cyan-300 rounded"></div>
            <span className="text-cyan-700">良好</span>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <div className="w-3 h-3 sm:w-4 sm:h-4 bg-orange-100 border border-orange-300 rounded"></div>
            <span className="text-orange-700">注意</span>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <div className="w-3 h-3 sm:w-4 sm:h-4 bg-red-100 border border-red-300 rounded"></div>
            <span className="text-red-700">要改善</span>
          </div>
        </div>
      </div>

      {/* Detailed Scores */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-4">
        <div className="card-container p-3 sm:p-4 text-center">
          <div className="text-lg sm:text-xl lg:text-2xl font-bold text-slate-800 mb-1">
            {result.words}/40
          </div>
          <div className="text-xs sm:text-sm text-slate-600 font-medium">
            語一致
          </div>
          <div className="w-full bg-slate-200 rounded-full h-2 mt-2">
            <div 
              className="bg-teal-500 h-2 rounded-full transition-all duration-1000"
              style={{ width: `${(result.words / 40) * 100}%` }}
            ></div>
          </div>
        </div>

        <div className="card-container p-3 sm:p-4 text-center">
          <div className="text-lg sm:text-xl lg:text-2xl font-bold text-slate-800 mb-1">
            {result.pron}/30
          </div>
          <div className="text-xs sm:text-sm text-slate-600 font-medium">
            発音
          </div>
          <div className="w-full bg-slate-200 rounded-full h-2 mt-2">
            <div 
              className="bg-cyan-500 h-2 rounded-full transition-all duration-1000"
              style={{ width: `${(result.pron / 30) * 100}%` }}
            ></div>
          </div>
        </div>

        <div className="card-container p-3 sm:p-4 text-center">
          <div className="text-lg sm:text-xl lg:text-2xl font-bold text-slate-800 mb-1">
            {result.intonation}/20
          </div>
          <div className="text-xs sm:text-sm text-slate-600 font-medium">
            イントネ
          </div>
          <div className="w-full bg-slate-200 rounded-full h-2 mt-2">
            <div 
              className="bg-purple-500 h-2 rounded-full transition-all duration-1000"
              style={{ width: `${(result.intonation / 20) * 100}%` }}
            ></div>
          </div>
        </div>

        <div className="card-container p-3 sm:p-4 text-center">
          <div className="text-lg sm:text-xl lg:text-2xl font-bold text-slate-800 mb-1">
            {result.pace}/10
          </div>
          <div className="text-xs sm:text-sm text-slate-600 font-medium">
            ペース
          </div>
          <div className="w-full bg-slate-200 rounded-full h-2 mt-2">
            <div 
              className="bg-orange-500 h-2 rounded-full transition-all duration-1000"
              style={{ width: `${(result.pace / 10) * 100}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Improvement Suggestions */}
      {result.highlights.length > 0 && (
        <div className="card-container p-4 sm:p-6">
          <h4 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <span>💡</span>
            改善ポイント
          </h4>
          <div className="space-y-3">
            {result.highlights.map((highlight, index) => (
              <div 
                key={index}
                className="flex items-start gap-3 p-3 bg-amber-50 rounded-lg border-l-4 border-amber-400"
              >
                <div className="flex-shrink-0 w-6 h-6 bg-amber-400 text-white rounded-full flex items-center justify-center text-sm font-bold">
                  {index + 1}
                </div>
                <div>
                  <span className="font-semibold text-slate-800">
                    "{highlight.word}"
                  </span>
                  <span className="text-slate-700 ml-2">
                    → {highlight.reason}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Encouragement */}
      <div className="text-center p-4 bg-teal-50 border border-teal-200 rounded-xl">
        <p className="text-teal-700 font-medium">
          🎉 今日の練習お疲れさまでした！明日も頑張りましょう！
        </p>
      </div>
    </div>
  )
}