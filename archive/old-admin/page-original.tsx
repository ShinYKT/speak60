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
  const [generatedData, setGeneratedData] = useState<VocabularyWord | null>(null)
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
        console.log('Loaded vocabulary data:', data) // Debug log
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
  
  // Stats are managed by useState and updated in loadVocabularyWords
  
  const handleWordClick = (word: VocabularyWord) => {
    setSelectedWord(word)
    setShowDetailModal(true)
  }
  
  // Determine category based on word characteristics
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
  
  // Determine difficulty based on word complexity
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
  
  // Simple syllable counter (approximation)
  const countSyllables = (word: string): number => {
    const vowels = 'aeiouyAEIOUY'
    let count = 0
    let previousWasVowel = false
    
    for (let i = 0; i < word.length; i++) {
      const isVowel = vowels.includes(word[i])
      if (isVowel && !previousWasVowel) {
        count++
      }
      previousWasVowel = isVowel
    }
    
    // Silent 'e' adjustment
    if (word.endsWith('e') && count > 1) {
      count--
    }
    
    return Math.max(1, count) // At least 1 syllable
  }
  
  // Generate word data using Free Dictionary API + Translation
  const generateWordData = async () => {
    if (!inputWord.trim()) {
      alert('単語を入力してください')
      return
    }
    
    setIsGenerating(true)
    try {
      // Step 1: Free Dictionary API
      const response = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${inputWord.trim()}`)
      
      if (!response.ok) {
        alert(`単語 "${inputWord}" の情報が見つかりませんでした`)
        return
      }
      
      const data = await response.json()
      const entry = data[0]
      
      // Find the best primary definition prioritizing common parts of speech
      let bestMeaning = null
      let bestDefinition = null
      
      // Priority order for parts of speech (most to least common)
      const partOfSpeechPriority = ['verb', 'noun', 'adjective', 'adverb', 'pronoun', 'preposition', 'interjection']
      
      // First, try to find a good definition from high-priority parts of speech
      for (const preferredPos of partOfSpeechPriority) {
        for (const meaning of entry.meanings || []) {
          if (meaning.partOfSpeech === preferredPos) {
            for (const def of meaning.definitions || []) {
              // Prefer definitions with examples and substantial content
              if (def.example && def.definition && def.definition.length > 10) {
                bestMeaning = meaning
                bestDefinition = def
                break
              }
            }
            if (bestDefinition) break
            
            // If no definition with example, take the first substantial one from this part of speech
            for (const def of meaning.definitions || []) {
              if (def.definition && def.definition.length > 10) {
                bestMeaning = meaning
                bestDefinition = def
                break
              }
            }
            if (bestDefinition) break
          }
        }
        if (bestDefinition) break
      }
      
      // If still no good definition found, fall back to any meaning
      if (!bestDefinition) {
        for (const meaning of entry.meanings || []) {
          for (const def of meaning.definitions || []) {
            if (def.definition && def.definition.length > 10) {
              bestMeaning = meaning
              bestDefinition = def
              break
            }
          }
          if (bestDefinition) break
        }
      }
      
      // Fallback to first available
      if (!bestDefinition) {
        bestMeaning = entry.meanings?.[0]
        bestDefinition = bestMeaning?.definitions?.[0]
      }
      
      // Get phonetic and audio from phonetics array, prioritizing US pronunciation
      let phoneticText = entry.phonetic || ''
      let audioUrl = ''
      
      if (entry.phonetics) {
        // First priority: US pronunciation with both text and audio
        for (const phon of entry.phonetics) {
          if (phon.text && phon.audio && 
              (phon.audio.includes('-us.mp3') || phon.audio.includes('curid=1197439'))) {
            phoneticText = phon.text
            audioUrl = phon.audio
            break
          }
        }
        
        // Second priority: US pronunciation text only
        if (!phoneticText) {
          for (const phon of entry.phonetics) {
            if (phon.text && 
                (phon.audio.includes('-us.mp3') || phon.audio.includes('curid=1197439') || 
                 phon.sourceUrl?.includes('curid=1197439'))) {
              phoneticText = phon.text
              break
            }
          }
        }
        
        // Third priority: US audio only (if no US text found yet)
        if (!audioUrl) {
          for (const phon of entry.phonetics) {
            if (phon.audio && 
                (phon.audio.includes('-us.mp3') || phon.audio.includes('curid=1197439'))) {
              audioUrl = phon.audio
              break
            }
          }
        }
        
        // Fourth priority: any pronunciation with both text and audio
        if (!phoneticText || !audioUrl) {
          for (const phon of entry.phonetics) {
            if (phon.text && phon.audio) {
              if (!phoneticText) phoneticText = phon.text
              if (!audioUrl) audioUrl = phon.audio
              if (phoneticText && audioUrl) break
            }
          }
        }
        
        // Fifth priority: any text
        if (!phoneticText) {
          for (const phon of entry.phonetics) {
            if (phon.text) {
              phoneticText = phon.text
              break
            }
          }
        }
        
        // Sixth priority: any audio
        if (!audioUrl) {
          for (const phon of entry.phonetics) {
            if (phon.audio) {
              audioUrl = phon.audio
              break
            }
          }
        }
      }
      
      // If no audio URL found, we'll use Web Speech API as fallback
      // (handled in the frontend component)
      
      const englishData = {
        word: entry.word || inputWord.trim(),
        phonetic: phoneticText,
        audioUrl: audioUrl,
        definition: bestDefinition?.definition || '',
        example: bestDefinition?.example || '',
        partOfSpeech: bestMeaning?.partOfSpeech || 'noun'
      }
      
      // Step 2: Translate definition and example to Japanese using server API
      const definitionJaResponse = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: englishData.definition })
      })
      const definitionJaData = await definitionJaResponse.json()
      const definitionJa = definitionJaData.translatedText
      
      let exampleJa = ''
      if (englishData.example) {
        const exampleJaResponse = await fetch('/api/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: englishData.example })
        })
        const exampleJaData = await exampleJaResponse.json()
        exampleJa = exampleJaData.translatedText
      }
      
      // Step 3: Process meanings for detailed modal view (DeepL Pro - higher limits)
      const allMeanings: VocabularyWord['allMeanings'] = []
      const MAX_MEANINGS = 5 // Increased limit for Pro plan
      const MAX_DEFINITIONS_PER_MEANING = 3 // Increased limit for Pro plan
      
      let meaningCount = 0
      for (const meaning of entry.meanings || []) {
        if (meaningCount >= MAX_MEANINGS) break
        
        const definitions = []
        let defCount = 0
        
        for (const def of meaning.definitions || []) {
          if (defCount >= MAX_DEFINITIONS_PER_MEANING) break
          
          if (def.definition && def.definition.length > 5) {
            // Minimal delay for Pro plan
            if (meaningCount > 0 || defCount > 0) {
              await new Promise(resolve => setTimeout(resolve, 100)) // Reduced to 100ms for Pro
            }
            
            // Translate each definition
            const defJaResponse = await fetch('/api/translate', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ text: def.definition })
            })
            const defJaData = await defJaResponse.json()
            
            let exampleJaForDef = ''
            if (def.example) {
              await new Promise(resolve => setTimeout(resolve, 100)) // Reduced delay for Pro plan
              const exJaResponse = await fetch('/api/translate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: def.example })
              })
              const exJaData = await exJaResponse.json()
              exampleJaForDef = exJaData.translatedText
            }
            
            definitions.push({
              definition: def.definition,
              definitionJa: defJaData.translatedText,
              example: def.example || '',
              exampleJa: exampleJaForDef
            })
            defCount++
          }
        }
        
        if (definitions.length > 0) {
          allMeanings.push({
            partOfSpeech: meaning.partOfSpeech,
            definitions: definitions
          })
          meaningCount++
        }
      }
      
      // Determine category based on part of speech and definition content
      const category = determineCategory(englishData.word, englishData.partOfSpeech, englishData.definition)
      
      // Determine difficulty based on word length and definition complexity
      const difficulty = determineDifficulty(englishData.word, englishData.definition)
      
      // Create complete word data
      const wordData: any = {
        id: Date.now().toString(),
        word: englishData.word,
        phonetic: englishData.phonetic,
        audioUrl: englishData.audioUrl,
        partOfSpeech: englishData.partOfSpeech,
        definition: englishData.definition,
        definitionJa: definitionJa,
        example: englishData.example,
        exampleJa: exampleJa,
        synonyms: [],
        antonyms: [],
        allMeanings: allMeanings,
        category: category,
        difficulty: difficulty
      }
      
      setGeneratedData(wordData)
    } catch (error) {
      console.error('Word generation error:', error)
      alert('単語生成中にエラーが発生しました')
    } finally {
      setIsGenerating(false)
    }
  }
  
  // Save generated word
  const handleSaveWord = async () => {
    if (!generatedData) {
      alert('保存する単語データがありません')
      return
    }
    
    try {
      const response = await fetch('/api/admin/vocabulary', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(generatedData)
      })
      
      if (response.ok) {
        const newWord = await response.json()
        setWords(prev => [...prev, newWord])
        setShowAddModal(false)
        // Reset states
        setInputWord('')
        setGeneratedData(null)
        alert('単語が正常に追加されました！')
      } else {
        const errorText = await response.text()
        console.error('Save error response:', response.status, errorText)
        alert(`単語の追加に失敗しました: ${response.status} - ${errorText}`)
      }
    } catch (error) {
      console.error('Add word error:', error)
      alert('単語追加中にエラーが発生しました')
    }
  }

  // Delete functionality disabled for now
  // const handleDeleteWord = async (wordId: string) => { ... }

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-600"></div>
        </div>
      </AdminLayout>
                                ))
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
              className="bg-amber-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-amber-700 transition-colors flex items-center"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              単語追加
            </button>
          </div>
        </div>
        
        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-xl bg-blue-100 text-blue-600 mr-4">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500">総単語数</h3>
                <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-xl bg-green-100 text-green-600 mr-4">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500">音声付き</h3>
                <p className="text-2xl font-bold text-gray-900">{stats.withAudio}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-xl bg-purple-100 text-purple-600 mr-4">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" />
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500">日本語訳</h3>
                <p className="text-2xl font-bold text-gray-900">{stats.withJapanese}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-xl bg-amber-100 text-amber-600 mr-4">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500">カテゴリ数</h3>
                <p className="text-2xl font-bold text-gray-900">{categories.length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                検索
              </label>
              <input
                type="text"
                placeholder="単語または日本語で検索..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                カテゴリ
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
              >
                <option value="">すべて</option>
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                難易度
              </label>
              <select
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
              >
                <option value="">すべて</option>
                {difficulties.map(diff => (
                  <option key={diff} value={diff}>{diff}</option>
                ))}
              </select>
            </div>
            
            <div className="flex items-end">
              <button
                onClick={() => {
                  setSearchTerm('')
                  setSelectedCategory('')
                  setSelectedDifficulty('')
                }}
                className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                リセット
              </button>
            </div>
          </div>
        </div>

        {/* Results Info */}
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-600">
            {filteredWords.length} 個の単語が表示されています
            {(searchTerm || selectedCategory || selectedDifficulty) && (
              <span className="ml-2 text-amber-600 font-medium">
                (フィルタ適用中)
              </span>
            )}
          </p>
        </div>
        
        {/* Words Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          {filteredWords.length === 0 ? (
            <div className="p-12 text-center">
              <div className="text-gray-400 mb-4">
                <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">条件に一致する単語が見つかりません</h3>
              <p className="text-gray-500">検索条件を変更するか、フィルタをリセットしてください</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      単語
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      発音記号
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      日本語意味
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      品詞
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      カテゴリ
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      難易度
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      状態
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      操作
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredWords.map((word) => (
                    <tr key={word.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div>
                            <div className="text-sm font-bold text-gray-900">
                              {word.word}
                            </div>
                            {word.audioUrl && (
                              <div className="flex items-center text-xs text-amber-600 mt-1">
                                <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 14.142M9 9h3.586l4 4H9V9z" />
                                </svg>
                                音声あり
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm text-gray-500 italic font-mono">
                          {word.phonetic || '-'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900 max-w-xs">
                          <div className="truncate">
                            {word.definitionJa || word.definition}
                          </div>
                          {word.definitionJa && word.definition && (
                            <div className="text-xs text-gray-400 mt-1 truncate italic">
                              {word.definition}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm text-gray-600 font-medium">
                          {word.partOfSpeech}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          {word.category}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          word.difficulty === 'easy' ? 'bg-green-100 text-green-800' :
                          word.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-blue-100 text-blue-800'
                        }`}>
                          {word.difficulty}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center space-x-2">
                          {word.definitionJa && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-green-100 text-green-700">
                              翻訳済
                            </span>
                          )}
                          {word.exampleJa && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-700">
                              例文済
                            </span>
                          )}
                          {word.audioUrl && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-amber-100 text-amber-700">
                              音声済
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-3">
                        <button
                          onClick={() => handleWordClick(word)}
                          className="text-blue-600 hover:text-blue-900 transition-colors"
                        >
                          詳細
                        </button>
                        <button
                          disabled
                          className="text-gray-400 cursor-not-allowed"
                          title="編集機能は開発中です"
                        >
                          編集
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
      
        {/* Word Detail Modal */}
        {showDetailModal && selectedWord && (
          <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
              <div className="fixed inset-0 bg-black bg-opacity-50 transition-opacity" onClick={() => setShowDetailModal(false)}></div>
              
              <div className="inline-block align-bottom bg-white rounded-2xl text-left overflow-hidden shadow-2xl transform transition-all sm:my-8 sm:align-middle sm:max-w-2xl sm:w-full">
                {/* Modal Header */}
                <div className="bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <h2 className="text-2xl font-bold text-white">{selectedWord.word}</h2>
                      {selectedWord.audioUrl && (
                        <button className="p-2 bg-white/20 rounded-full hover:bg-white/30 transition-colors">
                          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 14.142M9 9h3.586l4 4H9V9z" />
                          </svg>
                        </button>
                      )}
                    </div>
                    <button
                      onClick={() => setShowDetailModal(false)}
                      className="text-white/80 hover:text-white transition-colors"
                    >
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                  
                  {selectedWord.phonetic && (
                    <p className="text-white/90 mt-2 text-lg italic">{selectedWord.phonetic}</p>
                  )}
                </div>
                
                {/* Modal Content */}
                <div className="p-6 space-y-6">
                  {/* Definitions */}
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-3">意味・定義</h3>
                    <div className="bg-gray-50 rounded-xl p-4 space-y-3">
                      {selectedWord.definitionJa && (
                        <div>
                          <h4 className="text-sm font-medium text-gray-500 mb-1">日本語</h4>
                          <p className="text-gray-900">{selectedWord.definitionJa}</p>
                        </div>
                      )}
                      {selectedWord.definition && (
                        <div>
                          <h4 className="text-sm font-medium text-gray-500 mb-1">英語 (原文)</h4>
                          <p className="text-gray-700 italic">{selectedWord.definition}</p>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  {/* Examples */}
                  {(selectedWord.exampleJa || selectedWord.example) && (
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-3">例文</h3>
                      <div className="bg-blue-50 rounded-xl p-4 space-y-3">
                        {selectedWord.exampleJa && (
                          <div>
                            <h4 className="text-sm font-medium text-blue-600 mb-1">日本語訳</h4>
                            <p className="text-gray-900">{selectedWord.exampleJa}</p>
                          </div>
                        )}
                        {selectedWord.example && (
                          <div>
                            <h4 className="text-sm font-medium text-blue-600 mb-1">英語例文</h4>
                            <p className="text-gray-700 italic">{selectedWord.example}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                  
                  {/* Word Info */}
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-3">単語情報</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-white border border-gray-200 rounded-lg p-3">
                        <h4 className="text-xs font-medium text-gray-500 mb-1">品詞</h4>
                        <p className="text-gray-900 font-medium">{selectedWord.partOfSpeech}</p>
                      </div>
                      <div className="bg-white border border-gray-200 rounded-lg p-3">
                        <h4 className="text-xs font-medium text-gray-500 mb-1">カテゴリ</h4>
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          {selectedWord.category}
                        </span>
                      </div>
                      <div className="bg-white border border-gray-200 rounded-lg p-3">
                        <h4 className="text-xs font-medium text-gray-500 mb-1">難易度</h4>
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          selectedWord.difficulty === 'easy' ? 'bg-green-100 text-green-800' :
                          selectedWord.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-blue-100 text-blue-800'
                        }`}>
                          {selectedWord.difficulty}
                        </span>
                      </div>
                      <div className="bg-white border border-gray-200 rounded-lg p-3">
                        <h4 className="text-xs font-medium text-gray-500 mb-1">音声</h4>
                        <p className="text-sm">{selectedWord.audioUrl ? 'あり' : 'なし'}</p>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Modal Footer */}
                <div className="bg-gray-50 px-6 py-4 flex justify-end space-x-3">
                  <button
                    onClick={() => setShowDetailModal(false)}
                    className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    閉じる
                  </button>
                  <button
                    disabled
                    className="px-4 py-2 bg-amber-300 text-amber-700 rounded-lg opacity-60 cursor-not-allowed"
                    title="編集機能は開発中です"
                  >
                    編集
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
        
        {/* Add Word Modal */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
              <div className="fixed inset-0 bg-black bg-opacity-50 transition-opacity" onClick={() => setShowAddModal(false)}></div>
              
              <div className="inline-block align-bottom bg-white rounded-2xl text-left overflow-hidden shadow-2xl transform transition-all sm:my-8 sm:align-middle sm:max-w-3xl sm:w-full">
                {/* Modal Header */}
                <div className="bg-gradient-to-r from-green-500 to-emerald-500 px-6 py-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <h2 className="text-2xl font-bold text-white">新しい単語を追加</h2>
                    </div>
                    <button
                      onClick={() => setShowAddModal(false)}
                      className="text-white/80 hover:text-white transition-colors"
                    >
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                </div>
                
                {/* Modal Content */}
                <div className="p-6 space-y-6">
                  {!generatedData ? (
                    // Step 1: Word Input
                    <div className="text-center">
                      <div className="bg-blue-50 rounded-xl p-6">
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">Step 1: 単語を入力してください</h3>
                        <div className="max-w-md mx-auto space-y-4">
                          <input
                            type="text"
                            value={inputWord}
                            onChange={(e) => setInputWord(e.target.value)}
                            placeholder="例: hello"
                            className="w-full px-4 py-3 text-lg border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-center"
                            disabled={isGenerating}
                          />
                          <button
                            onClick={generateWordData}
                            disabled={!inputWord.trim() || isGenerating}
                            className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors font-medium"
                          >
                            {isGenerating ? (
                              <div className="flex items-center justify-center space-x-2">
                                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                <span>辞書APIから取得中...</span>
                              </div>
                            ) : '単語情報を生成'}
                          </button>
                        </div>
                        <p className="text-sm text-blue-700 mt-4">
                          Free Dictionary APIから自動取得 + Google翻訳で日本語補完
                        </p>
                      </div>
                    </div>
                  ) : (
                    // Step 2: Generated Data Preview
                    <div>
                      <div className="bg-green-50 rounded-xl p-6 mb-6">
                        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                          <svg className="w-5 h-5 text-green-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                          単語情報が生成されました
                        </h3>
                        <div className="space-y-6">
                          {/* Basic Information */}
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <span className="text-sm font-medium text-gray-700">単語:</span>
                              <p className="text-lg font-bold text-gray-900">{generatedData.word}</p>
                            </div>
                            <div>
                              <span className="text-sm font-medium text-gray-700">発音記号:</span>
                              <div className="flex items-center gap-2">
                                <p className="text-lg font-mono text-blue-600">{generatedData.phonetic || '-'}</p>
                                {generatedData.audioUrl && (
                                  <button
                                    onClick={() => {
                                      const audio = new Audio(generatedData.audioUrl)
                                      audio.play().catch(e => console.log('Audio play failed:', e))
                                    }}
                                    className="p-1 bg-blue-100 text-blue-600 rounded-full hover:bg-blue-200"
                                    title="発音を再生"
                                  >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                                    </svg>
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>

                          {/* Tags */}
                          {generatedData.tags && generatedData.tags.length > 0 && (
                            <div>
                              <span className="text-sm font-medium text-gray-700">タグ:</span>
                              <div className="flex flex-wrap gap-2 mt-1">
                                {generatedData.tags.map((tag: any, index: number) => (
                                  <span key={index} className="px-2 py-1 bg-red-100 text-red-800 text-sm rounded-full font-medium">
                                    {tag.name_ja || tag.name || '必須単語2800'}
                                  </span>
                                )}
                                <span className="px-2 py-1 bg-blue-100 text-blue-800 text-sm rounded-full">
                                  {generatedData.category}
                                </span>
                                <span className="px-2 py-1 bg-green-100 text-green-800 text-sm rounded-full">
                                  {generatedData.difficulty}
                                </span>
                              </div>
                            </div>
                          )}

                          {/* Primary Definition */}
                          <div className="border border-amber-200 rounded-lg p-4 bg-amber-50">
                            <h4 className="font-semibold text-amber-900 mb-2">主要定義 ({generatedData.partOfSpeech})</h4>
                            <div className="space-y-2">
                              <div>
                                <span className="text-sm font-medium text-gray-700">英語:</span>
                                <p className="text-gray-800 mt-1">{generatedData.definition}</p>
                              </div>
                              <div>
                                <span className="text-sm font-medium text-gray-700">日本語:</span>
                                <p className="text-gray-800 mt-1 bg-yellow-50 p-2 rounded border">
                                  {generatedData.definitionJa || '翻訳中...'}
                                </p>
                              </div>
                              {generatedData.example && (
                                <div className="space-y-1">
                                  <div>
                                    <span className="text-sm font-medium text-gray-700">例文:</span>
                                    <p className="text-gray-700 italic">"{generatedData.example}"</p>
                                  </div>
                                  {generatedData.exampleJa && (
                                    <p className="text-gray-600 bg-yellow-50 p-2 rounded border">
                                      「{generatedData.exampleJa}」
                                    </p>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* All Meanings */}
                          {generatedData.allMeanings && generatedData.allMeanings.length > 0 && (
                            <div>
                              <h4 className="font-semibold text-gray-900 mb-3">全ての意味 ({generatedData.allMeanings.length}個)</h4>
                              <div className="space-y-3 max-h-96 overflow-y-auto">
                                {generatedData.allMeanings.map((meaning, index) => (
                                  <div key={index} className="border border-gray-200 rounded-lg p-3 bg-gray-50">
                                    <div className="flex items-center gap-2 mb-2">
                                      <span className="px-2 py-1 bg-orange-200 text-orange-800 text-sm rounded font-medium">
                                        {meaning.partOfSpeech}
                                      </span>
                                    </div>
                                    {meaning.definitions.map((def: any, defIndex: number) => (
                                      <div key={defIndex} className="ml-4 space-y-1 mb-3 last:mb-0">
                                        <p className="text-gray-800">{def.definition}</p>
                                        {def.definitionJa && (
                                          <p className="text-gray-600 text-sm bg-white p-2 rounded border">
                                            {def.definitionJa}
                                          </p>
                                        )}
                                        {def.example && (
                                          <div className="text-sm">
                                            <p className="text-gray-600 italic">例: "{def.example}"</p>
                                            {def.exampleJa && (
                                              <p className="text-gray-500">「{def.exampleJa}」</p>
                                            )}
                                          </div>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Synonyms and Antonyms */}
                          {((generatedData.synonyms && generatedData.synonyms.length > 0) || 
                            (generatedData.antonyms && generatedData.antonyms.length > 0)) && (
                            <div className="grid grid-cols-2 gap-4">
                              {generatedData.synonyms && generatedData.synonyms.length > 0 && (
                                <div>
                                  <span className="text-sm font-medium text-gray-700">類義語:</span>
                                  <div className="flex flex-wrap gap-1 mt-1">
                                    {generatedData.synonyms.map((synonym, index) => (
                                      <span key={index} className="px-2 py-1 bg-green-100 text-green-800 text-sm rounded">
                                        {synonym}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              )}
                              {generatedData.antonyms && generatedData.antonyms.length > 0 && (
                                <div>
                                  <span className="text-sm font-medium text-gray-700">対義語:</span>
                                  <div className="flex flex-wrap gap-1 mt-1">
                                    {generatedData.antonyms.map((antonym, index) => (
                                      <span key={index} className="px-2 py-1 bg-red-100 text-red-800 text-sm rounded">
                                        {antonym}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Metadata */}
                          <div className="bg-gray-50 p-4 rounded-lg">
                            <h5 className="font-medium text-gray-800 mb-2">メタデータ</h5>
                            <div className="grid grid-cols-3 gap-4 text-sm">
                              <div>
                                <span className="font-medium text-gray-600">品詞:</span>
                                <p>{generatedData.partOfSpeech}</p>
                              </div>
                              <div>
                                <span className="font-medium text-gray-600">カテゴリ:</span>
                                <p>{generatedData.category}</p>
                              </div>
                              <div>
                                <span className="font-medium text-gray-600">難易度:</span>
                                <p>{generatedData.difficulty}</p>
                              </div>
                              <div>
                                <span className="font-medium text-gray-600">音節数:</span>
                                <p>{generatedData.syllableCount || 1}</p>
                              </div>
                              <div>
                                <span className="font-medium text-gray-600">文字数:</span>
                                <p>{generatedData.word.length}</p>
                              </div>
                              <div>
                                <span className="font-medium text-gray-600">音声URL:</span>
                                <p className="text-xs break-all">{generatedData.audioUrl ? '✓' : '×'}</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      {/* Action Buttons */}
                      <div className="flex space-x-3">
                        <button
                          onClick={() => {
                            setGeneratedData(null)
                            setInputWord('')
                          }}
                          className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                        >
                          やり直し
                        </button>
                        <button
                          onClick={handleSaveWord}
                          className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
                        >
                          この単語を保存
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
    </AdminLayout>
  )
}
