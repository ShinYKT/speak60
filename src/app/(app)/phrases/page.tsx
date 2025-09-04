'use client'

import { useState, useEffect } from 'react'
import { MagnifyingGlassIcon, SpeakerWaveIcon } from '@heroicons/react/24/outline'
// Supabaseクライアントのインポートを削除

interface Phrase {
  id: string
  day_index: number
  text: string
  japanese: string
  pronunciation?: string
  tips?: string
  category: string
  difficulty: number
  level: string
  theme?: string
  voice: string
  word_count: number
  estimated_duration: number
}

interface Category {
  name: string
  display_name: string
  color_code: string
}

export default function PhrasesPage() {
  const [phrases, setPhrases] = useState<Phrase[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedPhrase, setSelectedPhrase] = useState<Phrase | null>(null)

  // Supabaseクライアントの作成を削除
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [selectedLevel, setSelectedLevel] = useState<string>('all')

  useEffect(() => {
    loadPhrases()
    loadCategories()
  }, [])

  const loadPhrases = async () => {
    try {
      // APIからフレーズデータを取得するように変更
      const response = await fetch('/api/phrases')
      if (!response.ok) {
        throw new Error('Failed to fetch phrases')
      }
      
      const result = await response.json()
      setPhrases(result.phrases || [])
    } catch (error) {
      console.error('Error loading phrases:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadCategories = async () => {
    try {
      // カテゴリデータを適切なAPIエンドポイントから取得するように変更
      // ここではダミーデータを使用
      const dummyCategories: Category[] = [
        { name: 'greetings', display_name: '挨拶', color_code: '#FF6B6B' },
        { name: 'introductions', display_name: '自己紹介', color_code: '#4ECDC4' },
        { name: 'daily_life', display_name: '日常', color_code: '#45B7D1' },
        { name: 'travel', display_name: '旅行', color_code: '#96CEB4' },
        { name: 'food', display_name: '食事', color_code: '#FFEAA7' },
        { name: 'shopping', display_name: '買い物', color_code: '#DDA0DD' },
        { name: 'work', display_name: '仕事', color_code: '#98D8C8' },
        { name: 'health', display_name: '健康', color_code: '#F7DC6F' },
        { name: 'education', display_name: '教育', color_code: '#BB8FCE' },
        { name: 'entertainment', display_name: '娯楽', color_code: '#85C1E9' },
        { name: 'technology', display_name: 'テクノロジー', color_code: '#F8C471' },
        { name: 'environment', display_name: '環境', color_code: '#82E0AA' }
      ]
      setCategories(dummyCategories)
    } catch (error) {
      console.error('Error loading categories:', error)
    }
  }

  const filteredPhrases = phrases.filter(phrase => {
    const matchesSearch = searchQuery === '' || 
      phrase.text.toLowerCase().includes(searchQuery.toLowerCase()) ||
      phrase.japanese.includes(searchQuery)
    
    const matchesCategory = selectedCategory === 'all' || phrase.category === selectedCategory
    const matchesLevel = selectedLevel === 'all' || phrase.level === selectedLevel

    return matchesSearch && matchesCategory && matchesLevel
  })

  const playAudio = (phrase: Phrase) => {
    // CDN上の音声ファイルを最初に試す（正しいパス構造）
    const audioUrl = `${process.env.NEXT_PUBLIC_CDN_URL}/v1/en-us/${phrase.voice}/${phrase.id}.opus`
    const audio = new Audio(audioUrl)
    
    audio.play().catch((error) => {
      console.log('CDN音声再生失敗:', error.message)
      // フォールバック: Web Speech API
      if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(phrase.text)
        utterance.lang = 'en-US'
        utterance.rate = 0.8
        utterance.pitch = 1.0
        
        // 音声を設定（可能な場合）
        const voices = speechSynthesis.getVoices()
        const femaleVoice = voices.find(v => 
          v.lang.includes('en') && v.name.toLowerCase().includes('female')
        )
        if (femaleVoice) {
          utterance.voice = femaleVoice
        }
        
        speechSynthesis.speak(utterance)
      } else {
        console.error('音声再生機能がサポートされていません')
      }
    })
  }

  const getDifficultyColor = (difficulty: number) => {
    if (difficulty <= 2) return 'bg-green-100 text-green-700'
    if (difficulty <= 3) return 'bg-yellow-100 text-yellow-700'
    if (difficulty <= 4) return 'bg-orange-100 text-orange-700'
    return 'bg-red-100 text-red-700'
  }

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'beginner': return 'bg-blue-100 text-blue-700'
      case 'intermediate': return 'bg-purple-100 text-purple-700'
      case 'advanced': return 'bg-indigo-100 text-indigo-700'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  const getCategoryDisplay = (categoryName: string) => {
    const category = categories.find(c => c.name === categoryName)
    return category?.display_name || categoryName
  }

  const getCategoryColor = (categoryName: string) => {
    const category = categories.find(c => c.name === categoryName)
    return category?.color_code || '#6B7280'
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        <div className="card-container p-8 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-600 mx-auto mb-4"></div>
          <p className="text-amber-700">フレーズを読み込み中...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-2xl font-bold text-amber-900 mb-2">フレーズ集</h1>
        <p className="text-amber-700">365日の英語フレーズを学習しましょう</p>
      </div>

      {/* Search and Filters */}
      <div className="card-container p-4 space-y-4">
        {/* Search */}
        <div className="relative">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-amber-600 w-5 h-5" />
          <input
            type="text"
            placeholder="フレーズや日本語訳で検索..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border-2 border-amber-200 rounded-lg focus:outline-none focus:border-amber-400 bg-white"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="flex-1 px-3 py-2 border-2 border-amber-200 rounded-lg focus:outline-none focus:border-amber-400 bg-white"
          >
            <option value="all">すべてのカテゴリ</option>
            {categories.map(category => (
              <option key={category.name} value={category.name}>
                {category.display_name}
              </option>
            ))}
          </select>

          <select
            value={selectedLevel}
            onChange={(e) => setSelectedLevel(e.target.value)}
            className="flex-1 px-3 py-2 border-2 border-amber-200 rounded-lg focus:outline-none focus:border-amber-400 bg-white"
          >
            <option value="all">すべてのレベル</option>
            <option value="beginner">初級</option>
            <option value="intermediate">中級</option>
            <option value="advanced">上級</option>
          </select>
        </div>
      </div>

      {/* Results Count */}
      <div className="text-center text-amber-700">
        {filteredPhrases.length}個のフレーズが見つかりました
      </div>

      {/* Phrases Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredPhrases.map((phrase) => (
          <div
            key={phrase.id}
            className="card-container p-4 cursor-pointer hover:shadow-xl transition-shadow duration-200"
            onClick={() => setSelectedPhrase(phrase)}
          >
            {/* Day and badges */}
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2 py-1 text-xs font-medium bg-amber-100 text-amber-700 rounded-full">
                Day {phrase.day_index}
              </span>
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${getDifficultyColor(phrase.difficulty)}`}>
                ★{phrase.difficulty}
              </span>
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${getLevelColor(phrase.level)}`}>
                {phrase.level === 'beginner' ? '初級' : phrase.level === 'intermediate' ? '中級' : '上級'}
              </span>
            </div>

            {/* Phrase and audio */}
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-lg font-bold text-amber-900 flex-1">{phrase.text}</h3>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  playAudio(phrase)
                }}
                className="p-1 hover:bg-amber-100 rounded-full transition-colors ml-2"
              >
                <SpeakerWaveIcon className="w-5 h-5 text-amber-600" />
              </button>
            </div>

            {/* Japanese translation */}
            <p className="text-sm text-amber-800 mb-3">
              {phrase.japanese}
            </p>

            {/* Metadata */}
            <div className="flex items-center justify-between text-xs text-amber-600">
              <span 
                className="px-2 py-1 rounded-full"
                style={{ 
                  backgroundColor: `${getCategoryColor(phrase.category)}20`,
                  color: getCategoryColor(phrase.category)
                }}
              >
                {getCategoryDisplay(phrase.category)}
              </span>
              <div className="flex items-center gap-2">
                <span>{phrase.word_count}語</span>
                <span>・</span>
                <span>{phrase.estimated_duration}秒</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Empty State */}
      {filteredPhrases.length === 0 && !loading && (
        <div className="card-container p-12 text-center">
          <div className="text-6xl mb-4">💬</div>
          <h3 className="text-lg font-semibold text-amber-900 mb-2">フレーズが見つかりません</h3>
          <p className="text-amber-700">検索条件を変更してお試しください</p>
        </div>
      )}

      {/* Phrase Detail Modal */}
      {selectedPhrase && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-lg w-full max-h-[80vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-amber-900">フレーズ詳細</h2>
              <button
                onClick={() => setSelectedPhrase(null)}
                className="text-gray-500 hover:text-gray-700 text-2xl"
              >
                ×
              </button>
            </div>

            {/* Badges */}
            <div className="flex flex-wrap gap-2 mb-4">
              <span className="px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-sm font-medium">
                Day {selectedPhrase.day_index}
              </span>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${getDifficultyColor(selectedPhrase.difficulty)}`}>
                難易度 {selectedPhrase.difficulty}
              </span>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${getLevelColor(selectedPhrase.level)}`}>
                {selectedPhrase.level === 'beginner' ? '初級' : selectedPhrase.level === 'intermediate' ? '中級' : '上級'}
              </span>
            </div>

            {/* Phrase and audio */}
            <div className="mb-4">
              <h3 className="text-xl font-bold text-amber-900 mb-3">{selectedPhrase.text}</h3>
              <button
                onClick={() => playAudio(selectedPhrase)}
                className="px-3 py-1 bg-amber-500 text-white rounded-lg hover:bg-amber-600 transition-colors flex items-center gap-2"
              >
                <SpeakerWaveIcon className="w-4 h-4" />
                音声を再生
              </button>
            </div>

            {/* Content Section */}
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-amber-900 mb-4 border-b-2 border-amber-200 pb-2">内容</h3>
                <div className="space-y-4">
                  <div>
                    <h4 className="text-md font-medium text-amber-800 bg-amber-100 px-3 py-1 rounded-lg inline-block mb-2">
                      日本語訳
                    </h4>
                    <p className="text-amber-800 pl-4 border-l-4 border-amber-200">{selectedPhrase.japanese}</p>
                  </div>

                  {selectedPhrase.pronunciation && (
                    <div>
                      <h4 className="text-md font-medium text-amber-800 bg-amber-100 px-3 py-1 rounded-lg inline-block mb-2">
                        発音記号
                      </h4>
                      <p className="text-amber-800 pl-4 border-l-4 border-amber-200 font-mono">{selectedPhrase.pronunciation}</p>
                    </div>
                  )}

                  {selectedPhrase.tips && (
                    <div>
                      <h4 className="text-md font-medium text-amber-800 bg-amber-100 px-3 py-1 rounded-lg inline-block mb-2">
                        学習のポイント
                      </h4>
                      <div className="bg-gray-50 p-3 rounded-lg">
                        <p className="text-amber-700">{selectedPhrase.tips}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Metadata */}
              <div className="pt-4 border-t border-gray-200">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="font-medium text-amber-900">カテゴリ: </span>
                    <span className="text-amber-700">{getCategoryDisplay(selectedPhrase.category)}</span>
                  </div>
                  <div>
                    <span className="font-medium text-amber-900">音声: </span>
                    <span className="text-amber-700">{selectedPhrase.voice}</span>
                  </div>
                  <div>
                    <span className="font-medium text-amber-900">語数: </span>
                    <span className="text-amber-700">{selectedPhrase.word_count}語</span>
                  </div>
                  <div>
                    <span className="font-medium text-amber-900">推定時間: </span>
                    <span className="text-amber-700">{selectedPhrase.estimated_duration}秒</span>
                  </div>
                  {selectedPhrase.theme && (
                    <>
                      <div className="col-span-2">
                        <span className="font-medium text-amber-900">テーマ: </span>
                        <span className="text-amber-700">{selectedPhrase.theme}</span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}