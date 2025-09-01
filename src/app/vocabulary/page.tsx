'use client'

import { useState, useEffect } from 'react'
import { VocabularyWord } from '@/types/vocabulary'
import { MagnifyingGlassIcon, SpeakerWaveIcon } from '@heroicons/react/24/outline'
import { createSupabaseClient } from '@/lib/supabase-client'

export default function VocabularyPage() {
  const [words, setWords] = useState<VocabularyWord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('all')
  const [selectedWord, setSelectedWord] = useState<VocabularyWord | null>(null)

  const supabase = createSupabaseClient()

  useEffect(() => {
    const loadVocabulary = async () => {
      try {
        setIsLoading(true)
        
        const { data, error } = await supabase
          .from('vocabulary')
          .select(`
            *,
            vocabulary_word_tags (
              vocabulary_tags (
                id,
                name,
                name_ja,
                color
              )
            ),
            vocabulary_meanings (
              id,
              part_of_speech,
              definition,
              definition_ja,
              example,
              example_ja,
              order_index
            )
          `)
          .eq('is_active', true)
          .order('created_at', { ascending: false })

        if (error) {
          console.error('Error loading vocabulary:', error)
          return
        }

        // Transform data to include tags and meanings
        const transformedWords = data.map(word => {
          // Sort meanings by order_index
          const sortedMeanings = word.vocabulary_meanings?.sort((a: any, b: any) => 
            (a.order_index || 0) - (b.order_index || 0)
          ) || []
          
          // Extract primary meaning (first in order)
          const primaryMeaning = sortedMeanings[0]
          
          return {
            ...word,
            tags: word.vocabulary_word_tags?.map((wt: any) => wt.vocabulary_tags) || [],
            allMeanings: sortedMeanings,
            // Add legacy fields for backward compatibility
            definition: primaryMeaning?.definition || '',
            definition_ja: primaryMeaning?.definition_ja || '',
            part_of_speech: primaryMeaning?.part_of_speech || 'noun',
            example: primaryMeaning?.example || '',
            example_ja: primaryMeaning?.example_ja || ''
          }
        }) as VocabularyWord[]

        setWords(transformedWords)
      } catch (error) {
        console.error('Failed to load vocabulary:', error)
      } finally {
        setIsLoading(false)
      }
    }

    loadVocabulary()
  }, [])

  // Filter words based on search and filters
  const filteredWords = words.filter(word => {
    // Search in word, primary definition, and all meanings
    const matchesSearch = !searchTerm || 
      word.word.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (word.definition && word.definition.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (word.definition_ja && word.definition_ja.includes(searchTerm)) ||
      // Search through all meanings
      (word.allMeanings && word.allMeanings.some(meaning => 
        (meaning.definition && meaning.definition.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (meaning.definition_ja && meaning.definition_ja.includes(searchTerm))
      ))

    const matchesCategory = selectedCategory === 'all' || word.category === selectedCategory
    const matchesDifficulty = selectedDifficulty === 'all' || word.difficulty === selectedDifficulty

    return matchesSearch && matchesCategory && matchesDifficulty
  })

  const categories = ['all', ...Array.from(new Set(words.map(w => w.category)))]
  const difficulties = ['all', ...Array.from(new Set(words.map(w => w.difficulty)))]

  const playAudio = (audioUrl: string) => {
    if (audioUrl) {
      const audio = new Audio(audioUrl)
      audio.play().catch(error => {
        console.error('Audio playback failed:', error)
        // Fallback to Web Speech API
        if ('speechSynthesis' in window) {
          const utterance = new SpeechSynthesisUtterance(selectedWord?.word || '')
          utterance.lang = 'en-US'
          utterance.rate = 0.8
          speechSynthesis.speak(utterance)
        }
      })
    }
  }

  const getCategoryLabel = (category: string) => {
    const labels: Record<string, string> = {
      'all': '全てのカテゴリ',
      'basic': '基礎語彙',
      'actions': '動作・行為',
      'emotions': '感情・心理',
      'descriptions': '形容・特徴',
      'time_space': '時間・空間',
      'people': '人物・職業',
      'things': '物・道具',
      'nature': '自然・天候',
      'food': '食物・飲料',
      'home': '家庭・生活',
      'work': '仕事・学習',
      'society': '社会・文化'
    }
    return labels[category] || category
  }

  const getDifficultyLabel = (difficulty: string) => {
    const labels: Record<string, string> = {
      'all': '全ての難易度',
      'A1': 'A1 (基礎)',
      'A2': 'A2 (初級)',
      'B1': 'B1 (中級前)',
      'B2': 'B2 (中級後)',
      'C1': 'C1 (上級前)',
      'C2': 'C2 (上級後)'
    }
    return labels[difficulty] || difficulty
  }

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        <div className="card-container p-8 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-600 mx-auto mb-4"></div>
          <p className="text-amber-700">単語帳を読み込み中...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-2xl font-bold text-amber-900 mb-2">英単語帳</h1>
        <p className="text-amber-700">音声付きで英単語を学習しましょう</p>
      </div>

      {/* Search and Filters */}
      <div className="card-container p-4 space-y-4">
        {/* Search */}
        <div className="relative">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-amber-600 w-5 h-5" />
          <input
            type="text"
            placeholder="単語や意味で検索..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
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
            {categories.map(category => (
              <option key={category} value={category}>
                {getCategoryLabel(category)}
              </option>
            ))}
          </select>

          <select
            value={selectedDifficulty}
            onChange={(e) => setSelectedDifficulty(e.target.value)}
            className="flex-1 px-3 py-2 border-2 border-amber-200 rounded-lg focus:outline-none focus:border-amber-400 bg-white"
          >
            {difficulties.map(difficulty => (
              <option key={difficulty} value={difficulty}>
                {getDifficultyLabel(difficulty)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Results Count */}
      <div className="text-center text-amber-700">
        {filteredWords.length}語の単語が見つかりました
      </div>

      {/* Word Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredWords.map((word) => (
          <div
            key={word.id}
            className="card-container p-4 cursor-pointer hover:shadow-xl transition-shadow duration-200"
            onClick={() => setSelectedWord(word)}
          >
            {/* Tags */}
            {word.tags && word.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 mb-2">
                {word.tags.map((tag) => (
                  <span
                    key={tag.id}
                    className="px-2 py-1 text-xs font-medium rounded-full text-white"
                    style={{ backgroundColor: tag.color }}
                  >
                    {tag.name_ja || tag.name}
                  </span>
                ))}
              </div>
            )}

            {/* Word and pronunciation */}
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-lg font-bold text-amber-900">{word.word}</h3>
              {word.audio_url && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    playAudio(word.audio_url!)
                  }}
                  className="p-1 hover:bg-amber-100 rounded-full transition-colors"
                >
                  <SpeakerWaveIcon className="w-5 h-5 text-amber-600" />
                </button>
              )}
            </div>

            {/* Phonetic */}
            {word.phonetic && (
              <p className="text-sm text-amber-600 mb-2 font-mono">{word.phonetic}</p>
            )}

            {/* Definition */}
            <p className="text-sm text-amber-800 line-clamp-2">
              {word.definition_ja || word.definition || '定義がありません'}
            </p>

            {/* Metadata */}
            <div className="flex items-center justify-between mt-3 text-xs text-amber-600">
              <span className="px-2 py-1 bg-amber-100 rounded-full">
                {getDifficultyLabel(word.difficulty)}
              </span>
              <span className="px-2 py-1 bg-orange-100 rounded-full">
                {getCategoryLabel(word.category)}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Empty State */}
      {filteredWords.length === 0 && !isLoading && (
        <div className="card-container p-12 text-center">
          <div className="text-6xl mb-4">📚</div>
          <h3 className="text-lg font-semibold text-amber-900 mb-2">単語が見つかりません</h3>
          <p className="text-amber-700">検索条件を変更してお試しください</p>
        </div>
      )}

      {/* Word Detail Modal */}
      {selectedWord && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-lg w-full max-h-[80vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-amber-900">{selectedWord.word}</h2>
              <button
                onClick={() => setSelectedWord(null)}
                className="text-gray-500 hover:text-gray-700 text-2xl"
              >
                ×
              </button>
            </div>

            {/* Tags */}
            {selectedWord.tags && selectedWord.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-4">
                {selectedWord.tags.map((tag) => (
                  <span
                    key={tag.id}
                    className="px-3 py-1 text-sm font-medium rounded-full text-white"
                    style={{ backgroundColor: tag.color }}
                  >
                    {tag.name_ja || tag.name}
                  </span>
                ))}
              </div>
            )}

            {/* Audio and phonetic */}
            <div className="flex items-center gap-3 mb-4">
              {selectedWord.phonetic && (
                <span className="text-amber-600 font-mono text-lg">{selectedWord.phonetic}</span>
              )}
              {selectedWord.audio_url && (
                <button
                  onClick={() => playAudio(selectedWord.audio_url!)}
                  className="px-3 py-1 bg-amber-500 text-white rounded-lg hover:bg-amber-600 transition-colors flex items-center gap-2"
                >
                  <SpeakerWaveIcon className="w-4 h-4" />
                  発音を聞く
                </button>
              )}
            </div>

            {/* Meanings Section */}
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-amber-900 mb-4 border-b-2 border-amber-200 pb-2">意味</h3>
                {selectedWord.allMeanings && selectedWord.allMeanings.length > 0 ? (
                  <div className="space-y-4">
                    {/* Group meanings by part of speech */}
                    {Object.entries(
                      selectedWord.allMeanings.reduce((groups: Record<string, any[]>, meaning: any) => {
                        const pos = meaning.part_of_speech || 'noun';
                        if (!groups[pos]) {
                          groups[pos] = [];
                        }
                        // Ensure no duplicate definitions within the same part of speech group
                        if (!groups[pos].some(m => m.definition === meaning.definition)) {
                          groups[pos].push(meaning);
                        }
                        return groups;
                      }, {})
                    ).map(([partOfSpeech, meanings]) => (
                      <div key={partOfSpeech} className="space-y-3">
                        <h4 className="text-md font-medium text-amber-800 bg-amber-100 px-3 py-1 rounded-lg inline-block">
                          {partOfSpeech}
                        </h4>
                        <div className="pl-4 space-y-4">
                          {meanings.map((meaning: any, index: number) => (
                            <div key={index} className="border-l-4 border-amber-200 pl-4">
                              <p className="text-amber-800">
                                {meaning.definition_ja || meaning.definition || '定義がありません'}
                              </p>
                              {meaning.example && (
                                <div className="mt-2 bg-gray-50 p-3 rounded-lg">
                                  <p className="text-gray-700 italic mb-1">"{meaning.example}"</p>
                                  {meaning.example_ja && (
                                    <p className="text-amber-700">「{meaning.example_ja}」</p>
                                  )}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-amber-600">意味がありません</div>
                )}
              </div>

              {/* Metadata */}
              <div className="pt-4 border-t border-gray-200">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="font-medium text-amber-900">難易度: </span>
                    <span className="text-amber-700">{getDifficultyLabel(selectedWord.difficulty)}</span>
                  </div>
                  <div>
                    <span className="font-medium text-amber-900">カテゴリ: </span>
                    <span className="text-amber-700">{getCategoryLabel(selectedWord.category)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}