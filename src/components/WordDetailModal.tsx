'use client';

import { useState, useEffect } from 'react';
import { VocabularyWord } from '@/types/vocabulary';
import { translatePartOfSpeech, translateDifficulty, translateCategory } from '@/lib/vocabularyLocalization';

interface WordDetailModalProps {
  word: VocabularyWord | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function WordDetailModal({ word, isOpen, onClose }: WordDetailModalProps) {
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen || !word) return null;

  const playAudio = async () => {
    if (isPlaying) return;
    
    try {
      setIsPlaying(true);
      
      // Try to play audio URL first
      if (word.audioUrl) {
        try {
          const audio = new Audio(word.audioUrl);
          audio.onended = () => setIsPlaying(false);
          audio.onerror = () => {
            // If audio URL fails, fallback to Web Speech API
            console.warn('Audio URL failed, falling back to Web Speech API');
            playWithWebSpeech();
          };
          await audio.play();
          return;
        } catch (error) {
          console.warn('Audio URL failed, falling back to Web Speech API:', error);
        }
      }
      
      // Fallback to Web Speech API
      playWithWebSpeech();
    } catch (error) {
      console.error('Error playing audio:', error);
      setIsPlaying(false);
    }
  };
  
  const playWithWebSpeech = () => {
    if (!window.speechSynthesis) {
      console.error('Web Speech API not supported');
      setIsPlaying(false);
      return;
    }
    
    const utterance = new SpeechSynthesisUtterance(word.word);
    
    // Configure for US English
    utterance.lang = 'en-US';
    utterance.rate = 0.8;
    utterance.pitch = 1;
    
    // Try to find a US English voice
    const voices = window.speechSynthesis.getVoices();
    const usVoice = voices.find(voice => 
      voice.lang.startsWith('en-US') || voice.lang === 'en'
    );
    if (usVoice) {
      utterance.voice = usVoice;
    }
    
    utterance.onend = () => setIsPlaying(false);
    utterance.onerror = () => setIsPlaying(false);
    
    window.speechSynthesis.speak(utterance);
  };

  const difficultyColors = {
    easy: 'bg-green-50 border-green-200 text-green-800',
    medium: 'bg-yellow-50 border-yellow-200 text-yellow-800',
    basic: 'bg-blue-50 border-blue-200 text-blue-800'
  };

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 z-50 transition-opacity"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-0">
        <div className="bg-white rounded-2xl w-full h-full md:w-auto md:h-auto md:max-w-2xl md:max-h-[90vh] overflow-y-auto shadow-2xl">
          {/* Header */}
          <div className="sticky top-0 bg-white border-b border-gray-100 p-6 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div>
                <h2 className="text-2xl font-bold text-amber-900">{word.word}</h2>
                <div className="flex items-center gap-2 mt-1">
                  {word.phonetic && (
                    <span className="text-gray-600 italic">{word.phonetic}</span>
                  )}
                  {/* Always show audio button - will use Web Speech API if no audioUrl */}
                  <button
                    onClick={playAudio}
                    disabled={isPlaying}
                    className={`p-2 rounded-full transition-colors ${
                      isPlaying 
                        ? 'bg-gray-100 text-gray-400' 
                        : 'bg-amber-100 text-amber-600 hover:bg-amber-200'
                    }`}
                    title={word.audioUrl ? "Play pronunciation" : "Play pronunciation (synthesized)"}
                  >
                    {word.audioUrl ? (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                          d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                          d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-gray-100 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6">
            {/* Tags */}
            <div className="flex flex-wrap gap-2">
              <span className={`text-sm px-3 py-1 rounded-full border ${difficultyColors[word.difficulty]}`}>
                {translateDifficulty(word.difficulty)}
              </span>
              <span className="text-sm bg-gray-100 text-gray-700 px-3 py-1 rounded-full">
                {translateCategory(word.category)}
              </span>
            </div>

            {/* All Meanings */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-amber-900">意味・定義</h3>
              {word.allMeanings?.map((meaning, index) => (
                <div key={index} className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-sm font-medium text-amber-700 bg-amber-100 px-2 py-1 rounded">
                      {translatePartOfSpeech(meaning.partOfSpeech)}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {meaning.definitions.map((def, defIndex) => (
                      <div key={defIndex}>
                        <p className="text-gray-800">{def.definitionJa || def.definition}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* All Examples */}
            {(() => {
              const allExamples = [];
              
              // Main example
              if (word.example) {
                allExamples.push({
                  example: word.example,
                  exampleJa: word.exampleJa
                });
              }
              
              // Examples from all definitions
              word.allMeanings.forEach(meaning => {
                meaning.definitions.forEach(def => {
                  if (def.example && !allExamples.some(ex => ex.example === def.example)) {
                    allExamples.push({
                      example: def.example,
                      exampleJa: def.exampleJa
                    });
                  }
                });
              });
              
              return allExamples.length > 0 ? (
                <div>
                  <h3 className="text-lg font-semibold text-amber-900 mb-2">例文</h3>
                  <div className="space-y-2">
                    {allExamples.map((examplePair, index) => (
                      <div key={index} className="bg-blue-50 border-l-4 border-blue-400 p-4 rounded">
                        <p className="text-gray-700 italic">"{examplePair.example}"</p>
                        {examplePair.exampleJa && (
                          <p className="text-gray-600 mt-2">"{examplePair.exampleJa}"</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ) : null;
            })()}

            {/* Synonyms */}
            {word.synonyms && word.synonyms.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold text-amber-900 mb-2">類義語</h3>
                <div className="flex flex-wrap gap-2">
                  {word.synonyms.map((synonym, index) => (
                    <span key={index} className="text-sm bg-green-100 text-green-800 px-3 py-1 rounded-full">
                      {synonym}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Antonyms */}
            {word.antonyms && word.antonyms.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold text-amber-900 mb-2">対義語</h3>
                <div className="flex flex-wrap gap-2">
                  {word.antonyms.map((antonym, index) => (
                    <span key={index} className="text-sm bg-red-100 text-red-800 px-3 py-1 rounded-full">
                      {antonym}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}