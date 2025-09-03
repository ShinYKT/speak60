'use client';

import { useState } from 'react';
import { searchWord } from '@/lib/dictionaryApi';
import { vocabularyStorage } from '@/lib/vocabularyStorage';
import { VocabularyWord } from '@/types/dictionary';

export default function VocabularySearch() {
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;

    setIsLoading(true);
    setError(null);
    setResult(null);
    setSavedMessage(null);

    try {
      const wordData = await searchWord(searchTerm.trim());
      setResult(wordData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to search word');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveWord = () => {
    if (!result) return;

    try {
      vocabularyStorage.addWord({
        word: result.word,
        definition: result.definition,
        partOfSpeech: result.partOfSpeech,
        phonetic: result.phonetic,
        audioUrl: result.audioUrl,
        example: result.example,
        synonyms: result.synonyms || [],
        antonyms: result.antonyms || [],
        lastReviewed: undefined
      });
      
      setSavedMessage(`"${result.word}" added to your vocabulary!`);
      setTimeout(() => setSavedMessage(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save word');
    }
  };

  const playAudio = () => {
    if (result?.audioUrl) {
      const audio = new Audio(result.audioUrl);
      audio.play().catch(err => {
        console.error('Failed to play audio:', err);
        setError('Failed to play pronunciation audio');
      });
    }
  };

  return (
    <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-amber-100">
      <h2 className="text-2xl font-bold text-amber-900 mb-4">Dictionary Search</h2>
      
      <form onSubmit={handleSearch} className="mb-6">
        <div className="flex gap-2">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Enter a word to search..."
            className="flex-1 px-4 py-2 rounded-lg border border-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-400"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={isLoading || !searchTerm.trim()}
            className="px-6 py-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isLoading ? 'Searching...' : 'Search'}
          </button>
        </div>
      </form>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
          {error}
        </div>
      )}

      {savedMessage && (
        <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg text-green-700">
          {savedMessage}
        </div>
      )}

      {result && (
        <div className="space-y-4">
          <div className="border-t border-amber-100 pt-4">
            <div className="flex items-start justify-between mb-2">
              <div>
                <h3 className="text-xl font-bold text-amber-900">{result.word}</h3>
                <div className="flex items-center gap-3 mt-1">
                  <span className="text-sm text-amber-700 bg-amber-100 px-2 py-1 rounded">
                    {result.partOfSpeech}
                  </span>
                  {result.phonetic && (
                    <span className="text-sm text-gray-600 italic">{result.phonetic}</span>
                  )}
                  {result.audioUrl && (
                    <button
                      onClick={playAudio}
                      className="text-amber-600 hover:text-amber-700"
                      title="Play pronunciation"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                          d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                      </svg>
                    </button>
                  )}
                </div>
              </div>
              <button
                onClick={handleSaveWord}
                className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors text-sm"
              >
                Save to Vocabulary
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <h4 className="font-semibold text-amber-800 mb-1">Definition:</h4>
                <p className="text-gray-700">{result.definition}</p>
              </div>

              {result.example && (
                <div>
                  <h4 className="font-semibold text-amber-800 mb-1">Example:</h4>
                  <p className="text-gray-600 italic">"{result.example}"</p>
                </div>
              )}

              {result.synonyms && result.synonyms.length > 0 && (
                <div>
                  <h4 className="font-semibold text-amber-800 mb-1">Synonyms:</h4>
                  <div className="flex flex-wrap gap-2">
                    {result.synonyms.map((syn: string, idx: number) => (
                      <span key={idx} className="text-sm bg-blue-50 text-blue-700 px-2 py-1 rounded">
                        {syn}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {result.antonyms && result.antonyms.length > 0 && (
                <div>
                  <h4 className="font-semibold text-amber-800 mb-1">Antonyms:</h4>
                  <div className="flex flex-wrap gap-2">
                    {result.antonyms.map((ant: string, idx: number) => (
                      <span key={idx} className="text-sm bg-orange-50 text-orange-700 px-2 py-1 rounded">
                        {ant}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}