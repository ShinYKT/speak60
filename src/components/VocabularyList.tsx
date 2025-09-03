'use client';

import { useState, useEffect } from 'react';
import { vocabularyStorage } from '@/lib/vocabularyStorage';
import { VocabularyWord } from '@/types/dictionary';

export default function VocabularyList() {
  const [words, setWords] = useState<VocabularyWord[]>([]);
  const [filter, setFilter] = useState<'all' | 'mastered' | 'learning'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedWord, setSelectedWord] = useState<VocabularyWord | null>(null);

  useEffect(() => {
    loadWords();
  }, []);

  const loadWords = () => {
    const allWords = vocabularyStorage.getWords();
    setWords(allWords);
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this word?')) {
      vocabularyStorage.deleteWord(id);
      loadWords();
    }
  };

  const handleMarkReviewed = (id: string) => {
    vocabularyStorage.markAsReviewed(id);
    loadWords();
  };

  const playAudio = (audioUrl?: string) => {
    if (audioUrl) {
      const audio = new Audio(audioUrl);
      audio.play().catch(err => console.error('Failed to play audio:', err));
    }
  };

  const filteredWords = words.filter(word => {
    const matchesFilter = 
      filter === 'all' || 
      (filter === 'mastered' && word.mastered) ||
      (filter === 'learning' && !word.mastered);
    
    const matchesSearch = !searchQuery || 
      word.word.toLowerCase().includes(searchQuery.toLowerCase()) ||
      word.definition.toLowerCase().includes(searchQuery.toLowerCase());
    
    return matchesFilter && matchesSearch;
  });

  const stats = vocabularyStorage.getStatistics();

  return (
    <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-amber-100">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-amber-900 mb-4">My Vocabulary</h2>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
          <div className="bg-amber-50 p-3 rounded-lg">
            <div className="text-2xl font-bold text-amber-900">{stats.totalWords}</div>
            <div className="text-sm text-amber-700">Total Words</div>
          </div>
          <div className="bg-green-50 p-3 rounded-lg">
            <div className="text-2xl font-bold text-green-900">{stats.masteredWords}</div>
            <div className="text-sm text-green-700">Mastered</div>
          </div>
          <div className="bg-blue-50 p-3 rounded-lg">
            <div className="text-2xl font-bold text-blue-900">{stats.wordsAddedToday}</div>
            <div className="text-sm text-blue-700">Added Today</div>
          </div>
          <div className="bg-purple-50 p-3 rounded-lg">
            <div className="text-2xl font-bold text-purple-900">{stats.wordsReviewedToday}</div>
            <div className="text-sm text-purple-700">Reviewed Today</div>
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-3">
          <input
            type="text"
            placeholder="Search words..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 px-4 py-2 rounded-lg border border-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
          <div className="flex gap-2">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                filter === 'all' 
                  ? 'bg-amber-500 text-white' 
                  : 'bg-amber-100 text-amber-700 hover:bg-amber-200'
              }`}
            >
              All ({stats.totalWords})
            </button>
            <button
              onClick={() => setFilter('learning')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                filter === 'learning' 
                  ? 'bg-amber-500 text-white' 
                  : 'bg-amber-100 text-amber-700 hover:bg-amber-200'
              }`}
            >
              Learning ({stats.totalWords - stats.masteredWords})
            </button>
            <button
              onClick={() => setFilter('mastered')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                filter === 'mastered' 
                  ? 'bg-amber-500 text-white' 
                  : 'bg-amber-100 text-amber-700 hover:bg-amber-200'
              }`}
            >
              Mastered ({stats.masteredWords})
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-3 max-h-96 overflow-y-auto">
        {filteredWords.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            {searchQuery ? 'No words found matching your search.' : 'No words in your vocabulary yet.'}
          </div>
        ) : (
          filteredWords.map(word => (
            <div
              key={word.id}
              className="p-4 bg-white rounded-lg border border-amber-100 hover:border-amber-300 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-bold text-amber-900">{word.word}</h3>
                    <span className="text-xs bg-amber-100 text-amber-700 px-2 py-1 rounded">
                      {word.partOfSpeech}
                    </span>
                    {word.mastered && (
                      <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">
                        Mastered
                      </span>
                    )}
                    {word.phonetic && (
                      <span className="text-sm text-gray-500 italic">{word.phonetic}</span>
                    )}
                    {word.audioUrl && (
                      <button
                        onClick={() => playAudio(word.audioUrl)}
                        className="text-amber-600 hover:text-amber-700"
                        title="Play pronunciation"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                            d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                        </svg>
                      </button>
                    )}
                  </div>
                  <p className="text-sm text-gray-700 mb-2">{word.definition}</p>
                  {word.example && (
                    <p className="text-sm text-gray-500 italic mb-2">"{word.example}"</p>
                  )}
                  <div className="flex items-center gap-4 text-xs text-gray-500">
                    <span>Added: {new Date(word.addedAt).toLocaleDateString()}</span>
                    <span>Reviews: {word.reviewCount}</span>
                    {word.lastReviewed && (
                      <span>Last reviewed: {new Date(word.lastReviewed).toLocaleDateString()}</span>
                    )}
                  </div>
                </div>
                <div className="flex gap-2 ml-4">
                  <button
                    onClick={() => handleMarkReviewed(word.id)}
                    className="px-3 py-1 bg-blue-500 text-white rounded text-sm hover:bg-blue-600 transition-colors"
                    title="Mark as reviewed"
                  >
                    Review
                  </button>
                  <button
                    onClick={() => handleDelete(word.id)}
                    className="px-3 py-1 bg-red-500 text-white rounded text-sm hover:bg-red-600 transition-colors"
                    title="Delete word"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}