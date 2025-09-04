'use client'

import { useState, useEffect } from 'react'
import AdminLayout from '@/components/admin/AdminLayout'
import { VocabularyWord } from '@/types/vocabulary'

export default function VocabularyManagement() {
  const [words, setWords] = useState<VocabularyWord[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [selectedDifficulty, setSelectedDifficulty] = useState('')
  const [selectedWord, setSelectedWord] = useState<VocabularyWord | null>(null)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [inputWord, setInputWord] = useState('')
  const [generationProgress, setGenerationProgress] = useState<any[]>([])
  const [stats, setStats] = useState({
    total: 0,
    byDifficulty: {},
    byCategory: {},
    withAudio: 0,
    withJapanese: 0
  })

  useEffect(() => {
    loadVocabularyWords()
  }, [])

  const loadVocabularyWords = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await fetch('/api/admin/vocabulary')
      if (response.ok) {
        const data = await response.json()
        console.log('Loaded vocabulary data:', data)
        setWords(data)
        
        // Update stats
        setStats({
          total: data.length,
          byDifficulty: data.reduce((acc: any, word: any) => {
            acc[word.difficulty] = (acc[word.difficulty] || 0) + 1
            return acc
          }, {}),
          byCategory: data.reduce((acc: any, word: any) => {
            acc[word.category] = (acc[word.category] || 0) + 1
            return acc
          }, {}),
          withAudio: data.filter((word: any) => word.audio_url).length,
          withJapanese: data.filter((word: any) => word.definition_ja).length
        })
      } else {
        const errorText = await response.text()
        console.error('API Error:', response.status, errorText)
        setError(`単語データの読み込みに失敗しました: ${response.status}`)
      }
    } catch (error) {
      console.error('Error loading vocabulary:', error)
      setError('ネットワークエラーが発生しました')
    } finally {
      setLoading(false)
    }
  }

  const filteredWords = words.filter(word => {
    const matchesSearch = word.word.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = !selectedCategory || word.category === selectedCategory
    const matchesDifficulty = !selectedDifficulty || word.difficulty === selectedDifficulty
    
    return matchesSearch && matchesCategory && matchesDifficulty
  })

  // Get unique categories and difficulties from loaded words
  const categories = Array.from(new Set(words.map(word => word.category))).sort()
  const difficulties = Array.from(new Set(words.map(word => word.difficulty))).sort()

  const handleWordClick = (word: VocabularyWord) => {
    setSelectedWord(word)
    setShowDetailModal(true)
  }

  // Syllable counting utility
  const countSyllables = (word: string): number => {
    const syllables = word.toLowerCase().match(/[aeiouy]+/g)
    return syllables ? syllables.length : 1
  }

  // Category determination based on word characteristics
  const determineCategory = (word: string, partOfSpeech: string, definition: string): string => {
    const lowerWord = word.toLowerCase()
    const lowerDef = definition.toLowerCase()
    
    // Basic common words
    if (['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by'].includes(lowerWord)) {
      return 'basic'
    }
    
    // Emotions and feelings
    if (lowerDef.includes('feeling') || lowerDef.includes('emotion') || 
        ['happy', 'sad', 'angry', 'excited', 'worried', 'calm', 'nervous', 'proud'].includes(lowerWord)) {
      return 'emotions'
    }
    
    // Actions and verbs
    if (partOfSpeech === 'verb' || lowerDef.includes('to move') || lowerDef.includes('to do') || 
        lowerDef.includes('action')) {
      return 'actions'
    }
    
    // Descriptions and adjectives
    if (partOfSpeech === 'adjective' || lowerDef.includes('characteristic') || 
        lowerDef.includes('quality') || lowerDef.includes('appearance')) {
      return 'descriptions'
    }
    
    // Time related
    if (lowerDef.includes('time') || lowerDef.includes('when') || lowerDef.includes('duration') ||
        ['time', 'hour', 'day', 'week', 'month', 'year', 'moment', 'second', 'minute'].includes(lowerWord)) {
      return 'time'
    }
    
    // Things and objects
    if (partOfSpeech === 'noun' || lowerDef.includes('object') || lowerDef.includes('thing')) {
      return 'things'
    }
    
    // People
    if (lowerDef.includes('person') || lowerDef.includes('people') || lowerDef.includes('individual') ||
        ['man', 'woman', 'child', 'person', 'people', 'friend', 'family'].includes(lowerWord)) {
      return 'people'
    }
    
    return 'general'
  }
  
  // Determine difficulty based on word complexity and return CEFR levels
  const determineDifficulty = (word: string, definition: string): string => {
    const wordLength = word.length
    const defLength = definition.length
    const syllableCount = countSyllables(word)
    
    // Easy words: short, common, simple definition
    if (wordLength <= 4 && defLength <= 50 && syllableCount <= 2) {
      return 'A1'
    }
    
    // Medium words: longer, more complex definition
    if (wordLength >= 8 || defLength >= 100 || syllableCount >= 3) {
      return 'B2'
    }
    
    // Basic words: everything else
    return 'A2'
  }

  // Generate word data using Gemini AI
  const generateWordData = async () => {
    if (!inputWord.trim()) {
      alert('単語を入力してください')
      return
    }
    
    setIsGenerating(true)
    setGenerationProgress([])
    
    try {
      // Use the new Gemini AI generation API
      const response = await fetch('/api/admin/vocabulary/ai-generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ 
          word: inputWord.trim(),
          options: {
            includeCollocations: true,
            includeLearningNotes: true
          }
        })
      })
      
      if (!response.ok) {
        const errorData = await response.json()
        if (response.status === 429) {
          alert('レート制限に達しました。1分後に再試行してください。')
        } else if (response.status === 409 || errorData.error?.includes('既に登録')) {
          alert(`単語 "${inputWord}" は既に登録されています`)
        } else {
          alert(errorData.error || `単語 "${inputWord}" の生成に失敗しました`)
        }
        
        // エラーでも進捗情報があれば表示
        if (errorData.progress) {
          setGenerationProgress(errorData.progress)
        }
        return
      }
      
      const data = await response.json()
      
      if (data.success) {
        // 進捗情報を更新
        if (data.metadata?.progress) {
          setGenerationProgress(data.metadata.progress)
        }
        
        // 生成・保存成功
        alert(data.message || `単語「${inputWord}」を正常に生成・保存しました`)
        
        // モーダルを閉じてリストを更新
        setInputWord('')
        setShowAddModal(false)
        setGenerationProgress([])
        await loadVocabularyWords()
        
      } else {
        alert('単語の生成に失敗しました')
      }
    } catch (error) {
      console.error('Word generation error:', error)
      alert('単語生成中にエラーが発生しました')
    } finally {
      setIsGenerating(false)
    }
  }


  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-600"></div>
        </div>
      </AdminLayout>
    )
  }
  
  if (error) {
    return (
      <AdminLayout>
        <div className="bg-red-50 border border-red-200 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-red-800 mb-2">エラーが発生しました</h3>
          <p className="text-red-700 mb-4">{error}</p>
          <button
            onClick={loadVocabularyWords}
            className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
          >
            再試行
          </button>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">単語管理</h1>
            <p className="text-gray-600 mt-2">
              現在 {stats.total} 個の単語が登録されています
            </p>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={loadVocabularyWords}
              className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors flex items-center"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              更新
            </button>
            <button
              onClick={() => setShowAddModal(true)}
              className="bg-amber-600 text-white px-4 py-2 rounded-lg hover:bg-amber-700 transition-colors flex items-center"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              追加
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-gray-500">総単語数</h3>
                <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-gray-500">音声付き</h3>
                <p className="text-2xl font-bold text-gray-900">{stats.withAudio}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-gray-500">日本語訳</h3>
                <p className="text-2xl font-bold text-gray-900">{stats.withJapanese}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Search and Filter */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <input
                type="text"
                placeholder="単語を検索..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-amber-500 focus:border-amber-500"
              />
            </div>
            <div className="flex gap-4">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-amber-500 focus:border-amber-500"
              >
                <option value="">全カテゴリ</option>
                {categories.map(category => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
              <select
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-amber-500 focus:border-amber-500"
              >
                <option value="">全難易度</option>
                {difficulties.map(difficulty => (
                  <option key={difficulty} value={difficulty}>{difficulty}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Words List */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900">
              単語一覧 ({filteredWords.length} 件)
            </h2>
          </div>
          <div className="divide-y divide-gray-200">
            {filteredWords.map(word => (
              <div key={word.id} className="px-6 py-4 hover:bg-gray-50 cursor-pointer transition-colors"
                   onClick={() => handleWordClick(word)}>
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 flex-wrap">
                      <h3 className="text-lg font-medium text-gray-900">{word.word}</h3>
                      {word.phonetic && (
                        <span className="text-sm text-gray-500">/{word.phonetic}/</span>
                      )}
                      {/* Primary part of speech */}
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full font-medium">
                        {word.partOfSpeech}
                      </span>
                      {/* Additional parts of speech from allMeanings */}
                      {word.allMeanings && word.allMeanings.length > 1 && (
                        <div className="flex items-center space-x-1">
                          {Array.from(new Set(
                            word.allMeanings
                              .map((meaning: any) => meaning.partOfSpeech)
                              .filter((pos: string) => pos !== word.partOfSpeech)
                          )).slice(0, 2).map((pos: string, index: number) => (
                            <span key={index} className="px-2 py-1 bg-orange-100 text-orange-700 text-xs rounded-full">
                              {pos}
                            </span>
                          ))}
                          {word.allMeanings.length > 3 && (
                            <span className="text-xs text-gray-500 font-medium">
                              +{word.allMeanings.length - 3}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="mt-1 space-y-1">
                      <p className="text-gray-600">{word.definition}</p>
                      {word.allMeanings && word.allMeanings.length > 1 && (
                        <p className="text-sm text-blue-600 font-medium">
                          {word.allMeanings.length}種類の品詞で{' '}
                          {word.allMeanings.reduce((total: number, meaning: any) => 
                            total + (meaning.definitions?.length || 1), 0)}個の意味
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 flex-wrap gap-2">
                    <span className="px-2 py-1 bg-gray-100 text-gray-800 text-xs rounded">
                      {word.difficulty}
                    </span>
                    <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded">
                      {word.category}
                    </span>
                    {/* Tags */}
                    {word.tags && word.tags.length > 0 && word.tags.map((tag: any) => (
                      <span 
                        key={tag.id}
                        className="px-2 py-1 text-xs rounded font-medium"
                        style={{
                          backgroundColor: tag.color ? `${tag.color}20` : '#fbbf24',
                          color: tag.color || '#92400e',
                          border: `1px solid ${tag.color || '#fbbf24'}`
                        }}
                      >
                        {tag.name_ja || tag.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Add Word Modal */}
        {showAddModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-gray-900">新しい単語を追加</h2>
                  <button 
                    onClick={() => {
                      setShowAddModal(false)
                      setInputWord('')
                      setGenerationProgress([])
                    }}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <div className="space-y-6">
                  {/* Input Section */}
                  <div className="flex gap-4">
                    <input
                      type="text"
                      placeholder="単語を入力してください (例: set)"
                      value={inputWord}
                      onChange={(e) => setInputWord(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && !isGenerating && generateWordData()}
                      className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-amber-500 focus:border-amber-500 text-lg"
                    />
                    <button
                      onClick={generateWordData}
                      disabled={isGenerating || !inputWord.trim()}
                      className="px-6 py-3 bg-amber-600 text-white rounded-lg hover:bg-amber-700 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center"
                    >
                      {isGenerating ? (
                        <>
                          <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          生成中...
                        </>
                      ) : (
                        'AI生成（Gemini）'
                      )}
                    </button>
                  </div>

                  {/* Generation Progress Display */}
                  {generationProgress.length > 0 && (
                    <div className="bg-blue-50 rounded-xl p-4 space-y-2">
                      <h3 className="text-sm font-semibold text-blue-900">生成進捗</h3>
                      <div className="space-y-1">
                        {generationProgress.map((progress, index) => (
                          <div key={index} className="flex items-center space-x-2 text-sm">
                            <span className={`w-4 h-4 rounded-full ${
                              progress.completed ? 'bg-green-500' : 'bg-red-500'
                            }`}></span>
                            <span className={progress.completed ? 'text-green-700' : 'text-red-700'}>
                              {progress.stage}
                            </span>
                            {progress.error && (
                              <span className="text-xs text-red-600">({progress.error})</span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                </div>
              </div>
            </div>
          </div>
        )}

        {/* Word Detail Modal - Enhanced for Multi-Part-of-Speech */}
        {showDetailModal && selectedWord && (
          <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-5xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center space-x-4">
                    <h2 className="text-3xl font-bold text-gray-900">{selectedWord.word}</h2>
                    {selectedWord.phonetic && (
                      <span className="text-xl text-gray-600">/{selectedWord.phonetic}/</span>
                    )}
                    {selectedWord.audioUrl && (
                      <button
                        onClick={() => {
                          const audio = new Audio(selectedWord.audioUrl)
                          audio.play()
                        }}
                        className="p-2 bg-blue-100 text-blue-600 rounded-full hover:bg-blue-200 transition-colors"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.899a9 9 0 010 14.142M8.586 5.586A2 2 0 0010 5h4a2 2 0 011.414.586l3 3A2 2 0 0119 10v4a2 2 0 01-.586 1.414l-3 3A2 2 0 0114 19h-4a2 2 0 01-1.414-.586l-3-3A2 2 0 015 14v-4a2 2 0 01.586-1.414l3-3z" />
                        </svg>
                      </button>
                    )}
                  </div>
                  <button 
                    onClick={() => setShowDetailModal(false)}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                {/* Word Metadata */}
                <div className="bg-gray-50 rounded-xl p-4 mb-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div>
                      <span className="font-medium text-gray-700">カテゴリ: </span>
                      <span className="px-2 py-1 bg-green-200 text-green-800 rounded">
                        {selectedWord.category}
                      </span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">難易度: </span>
                      <span className="px-2 py-1 bg-purple-200 text-purple-800 rounded">
                        {selectedWord.difficulty}
                      </span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">出典: </span>
                      <span className="text-gray-600">{(selectedWord as any).source || 'generated'}</span>
                    </div>
                  </div>
                  
                  {/* Tags */}
                  {selectedWord.tags && selectedWord.tags.length > 0 && (
                    <div className="mt-4">
                      <span className="font-medium text-gray-700">タグ: </span>
                      <div className="flex flex-wrap gap-2 mt-1">
                        {selectedWord.tags.map((tag: any, index: number) => (
                          <span 
                            key={index} 
                            className="px-2 py-1 text-xs rounded-full font-medium"
                            style={{backgroundColor: `${tag.color}20`, color: tag.color}}
                          >
                            {tag.name_ja || tag.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Primary Definition */}
                <div className="bg-blue-50 rounded-xl p-6 mb-6">
                  <div className="flex items-center gap-3 mb-4">
                    <span className="px-3 py-1 bg-blue-200 text-blue-800 text-sm rounded-full font-medium">
                      主要: {selectedWord.partOfSpeech}
                    </span>
                    <h3 className="text-lg font-semibold text-blue-900">主定義</h3>
                  </div>
                  
                  <div className="space-y-3">
                    <p className="text-gray-800 leading-relaxed text-lg">{selectedWord.definition}</p>
                    {selectedWord.definitionJa && (
                      <p className="text-gray-700 bg-white p-3 rounded border-l-4 border-blue-400">
                        {selectedWord.definitionJa}
                      </p>
                    )}
                    
                    {selectedWord.example && (
                      <div className="bg-white rounded-lg p-4">
                        <p className="text-gray-700 italic mb-1">例: "{selectedWord.example}"</p>
                        {selectedWord.exampleJa && (
                          <p className="text-gray-600 text-sm">「{selectedWord.exampleJa}」</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* All Meanings (Multi-Part-of-Speech) */}
                {selectedWord.allMeanings && selectedWord.allMeanings.length > 0 && (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xl font-bold text-gray-900">全ての意味</h3>
                      <div className="flex items-center space-x-3 text-sm text-gray-600">
                        <span className="px-3 py-1 bg-amber-100 text-amber-800 rounded-full font-medium">
                          {Array.from(new Set(selectedWord.allMeanings.map((m: any) => m.partOfSpeech))).length}種類の品詞
                        </span>
                        <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full font-medium">
                          {selectedWord.allMeanings.reduce((total: number, meaning: any) => 
                            total + (meaning.definitions?.length || 1), 0)}個の意味
                        </span>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      {selectedWord.allMeanings.map((meaning: any, meaningIndex: number) => (
                        <div key={meaningIndex} className="border border-gray-200 rounded-xl p-5 bg-gray-50">
                          <div className="flex items-center gap-3 mb-4">
                            <span className="px-3 py-2 bg-orange-200 text-orange-800 text-sm rounded-lg font-semibold">
                              {meaning.partOfSpeech}
                            </span>
                            <span className="text-sm text-gray-600">
                              {meaning.definitions?.length || 1}個の定義
                            </span>
                          </div>
                          
                          <div className="space-y-4">
                            {(meaning.definitions || [meaning]).map((def: any, defIndex: number) => (
                              <div key={defIndex} className="bg-white rounded-lg p-4 border-l-4 border-orange-300">
                                <div className="space-y-3">
                                  <p className="text-gray-800 font-medium leading-relaxed">
                                    {def.definition}
                                  </p>
                                  {def.definitionJa && (
                                    <p className="text-gray-600 text-sm bg-gray-50 p-3 rounded border">
                                      {def.definitionJa}
                                    </p>
                                  )}
                                  {def.example && (
                                    <div className="bg-blue-50 rounded-lg p-3">
                                      <p className="text-gray-700 italic text-sm mb-1">
                                        例: "{def.example}"
                                      </p>
                                      {def.exampleJa && (
                                        <p className="text-gray-600 text-xs">
                                          「{def.exampleJa}」
                                        </p>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Additional Information */}
                {(((selectedWord as any).synonyms?.length ?? 0) > 0 || ((selectedWord as any).antonyms?.length ?? 0) > 0) && (
                  <div className="bg-gray-50 rounded-xl p-6 mt-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">関連語</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {(((selectedWord as any).synonyms?.length ?? 0) > 0) && (
                        <div>
                          <h4 className="font-medium text-gray-700 mb-2">類義語:</h4>
                          <div className="flex flex-wrap gap-2">
                            {(selectedWord as any).synonyms.map((synonym: string, index: number) => (
                              <span key={index} className="px-2 py-1 bg-green-100 text-green-800 text-sm rounded">
                                {synonym}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {(((selectedWord as any).antonyms?.length ?? 0) > 0) && (
                        <div>
                          <h4 className="font-medium text-gray-700 mb-2">対義語:</h4>
                          <div className="flex flex-wrap gap-2">
                            {(selectedWord as any).antonyms.map((antonym: string, index: number) => (
                              <span key={index} className="px-2 py-1 bg-red-100 text-red-800 text-sm rounded">
                                {antonym}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Close Button */}
                <div className="flex justify-end mt-8">
                  <button
                    onClick={() => setShowDetailModal(false)}
                    className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                  >
                    閉じる
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
