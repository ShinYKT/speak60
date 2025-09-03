'use client';

import { useState, useEffect } from 'react';
import { vocabularyStorage } from '@/lib/vocabularyStorage';
import { VocabularyWord } from '@/types/dictionary';

export default function VocabularyFlashcards() {
  const [words, setWords] = useState<VocabularyWord[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showDefinition, setShowDefinition] = useState(false);
  const [mode, setMode] = useState<'all' | 'learning'>('learning');
  const [sessionStats, setSessionStats] = useState({
    reviewed: 0,
    correct: 0,
    incorrect: 0
  });

  useEffect(() => {
    loadWords();
  }, [mode]);

  const loadWords = () => {
    const allWords = mode === 'all' 
      ? vocabularyStorage.getWords() 
      : vocabularyStorage.getWordsByStatus(false);
    
    // Shuffle words for random practice
    const shuffled = [...allWords].sort(() => Math.random() - 0.5);
    setWords(shuffled);
    setCurrentIndex(0);
    setShowDefinition(false);
  };

  const currentWord = words[currentIndex];

  const handleNext = (knew: boolean) => {
    if (!currentWord) return;

    // Mark as reviewed
    vocabularyStorage.markAsReviewed(currentWord.id);
    
    // Update session stats
    setSessionStats(prev => ({
      reviewed: prev.reviewed + 1,
      correct: knew ? prev.correct + 1 : prev.correct,
      incorrect: !knew ? prev.incorrect + 1 : prev.incorrect
    }));

    // Move to next word
    if (currentIndex < words.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setShowDefinition(false);
    } else {
      // End of deck
      alert(`Session complete! Reviewed: ${sessionStats.reviewed + 1}, Correct: ${sessionStats.correct + (knew ? 1 : 0)}`);
      loadWords(); // Restart with shuffled deck
      setSessionStats({ reviewed: 0, correct: 0, incorrect: 0 });
    }
  };

  const playAudio = () => {
    if (currentWord?.audioUrl) {
      const audio = new Audio(currentWord.audioUrl);
      audio.play().catch(err => console.error('Failed to play audio:', err));
    }
  };

  if (words.length === 0) {
    return (
      <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-amber-100">
        <h2 className="text-2xl font-bold text-amber-900 mb-4">Flashcard Practice</h2>
        <div className="text-center py-12 text-gray-500">
          {mode === 'learning' 
            ? 'No words to practice. Add some words to your vocabulary first!'
            : 'No words in your vocabulary yet.'}
        </div>
        <div className="flex justify-center gap-2 mt-4">
          <button
            onClick={() => setMode('all')}
            className={`px-4 py-2 rounded-lg transition-colors ${
              mode === 'all' 
                ? 'bg-amber-500 text-white' 
                : 'bg-amber-100 text-amber-700 hover:bg-amber-200'
            }`}
          >
            All Words
          </button>
          <button
            onClick={() => setMode('learning')}
            className={`px-4 py-2 rounded-lg transition-colors ${
              mode === 'learning' 
                ? 'bg-amber-500 text-white' 
                : 'bg-amber-100 text-amber-700 hover:bg-amber-200'
            }`}
          >
            Learning Only
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-amber-100">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-amber-900 mb-4">Flashcard Practice</h2>
        
        <div className="flex justify-between items-center mb-4">
          <div className="flex gap-2">
            <button
              onClick={() => setMode('all')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                mode === 'all' 
                  ? 'bg-amber-500 text-white' 
                  : 'bg-amber-100 text-amber-700 hover:bg-amber-200'
              }`}
            >
              All Words
            </button>
            <button
              onClick={() => setMode('learning')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                mode === 'learning' 
                  ? 'bg-amber-500 text-white' 
                  : 'bg-amber-100 text-amber-700 hover:bg-amber-200'
              }`}
            >
              Learning Only
            </button>
          </div>
          
          <div className="flex gap-4 text-sm">
            <span className="text-gray-600">
              Card {currentIndex + 1} of {words.length}
            </span>
            <span className="text-green-600">
              Correct: {sessionStats.correct}
            </span>
            <span className="text-red-600">
              Incorrect: {sessionStats.incorrect}
            </span>
          </div>
        </div>
      </div>

      {currentWord && (
        <div className="space-y-6">
          <div 
            className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-xl p-8 min-h-[300px] flex flex-col justify-center items-center cursor-pointer transition-transform hover:scale-[1.02]"
            onClick={() => setShowDefinition(!showDefinition)}
          >
            {!showDefinition ? (
              <div className="text-center">
                <h3 className="text-3xl font-bold text-amber-900 mb-3">{currentWord.word}</h3>
                <div className="flex items-center justify-center gap-3">
                  <span className="text-sm bg-amber-200 text-amber-800 px-3 py-1 rounded">
                    {currentWord.partOfSpeech}
                  </span>
                  {currentWord.phonetic && (
                    <span className="text-lg text-gray-600 italic">{currentWord.phonetic}</span>
                  )}
                  {currentWord.audioUrl && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        playAudio();
                      }}
                      className="text-amber-600 hover:text-amber-700"
                      title="Play pronunciation"
                    >
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                          d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                      </svg>
                    </button>
                  )}
                </div>
                <p className="mt-6 text-gray-500">Click to reveal definition</p>
              </div>
            ) : (
              <div className="text-center space-y-4 max-w-md">
                <h4 className="text-xl font-semibold text-amber-800">Definition:</h4>
                <p className="text-gray-700">{currentWord.definition}</p>
                {currentWord.example && (
                  <>
                    <h4 className="text-lg font-semibold text-amber-800 mt-4">Example:</h4>
                    <p className="text-gray-600 italic">"{currentWord.example}"</p>
                  </>
                )}
                {currentWord.synonyms.length > 0 && (
                  <div className="mt-4">
                    <h4 className="text-sm font-semibold text-amber-800 mb-2">Synonyms:</h4>
                    <div className="flex flex-wrap justify-center gap-2">
                      {currentWord.synonyms.map((syn, idx) => (
                        <span key={idx} className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                          {syn}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex justify-center gap-4">
            <button
              onClick={() => handleNext(false)}
              className="px-6 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
              disabled={!showDefinition}
            >
              Didn't Know
            </button>
            <button
              onClick={() => setShowDefinition(!showDefinition)}
              className="px-6 py-3 bg-amber-500 text-white rounded-lg hover:bg-amber-600 transition-colors"
            >
              {showDefinition ? 'Hide' : 'Show'} Definition
            </button>
            <button
              onClick={() => handleNext(true)}
              className="px-6 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
              disabled={!showDefinition}
            >
              Knew It!
            </button>
          </div>

          <div className="text-center text-sm text-gray-500">
            {currentWord.mastered && (
              <span className="inline-block bg-green-100 text-green-700 px-3 py-1 rounded mb-2">
                Mastered ({currentWord.reviewCount} reviews)
              </span>
            )}
            {!currentWord.mastered && (
              <span>Reviews: {currentWord.reviewCount} / 5 to master</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}