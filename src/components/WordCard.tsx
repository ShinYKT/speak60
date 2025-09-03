'use client';

import { VocabularyWord } from '@/types/vocabulary';
import { translatePartOfSpeech, translateDifficulty } from '@/lib/vocabularyLocalization';

interface WordCardProps {
  word: VocabularyWord;
  onClick: (word: VocabularyWord) => void;
}

const difficultyColors = {
  easy: 'bg-green-50 border-green-200 text-green-800',
  medium: 'bg-yellow-50 border-yellow-200 text-yellow-800',
  basic: 'bg-blue-50 border-blue-200 text-blue-800'
};

const categoryColors = {
  emotions: 'bg-red-100',
  descriptions: 'bg-purple-100',
  actions: 'bg-blue-100',
  people: 'bg-orange-100',
  things: 'bg-green-100',
  time: 'bg-indigo-100',
  basic: 'bg-gray-100'
};

export default function WordCard({ word, onClick }: WordCardProps) {
  return (
    <div
      onClick={() => onClick(word)}
      className={`${categoryColors[word.category as keyof typeof categoryColors] || categoryColors.basic} 
        rounded-xl p-4 cursor-pointer transition-all duration-200 hover:scale-105 hover:shadow-lg 
        border border-white/50 backdrop-blur-sm`}
    >
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-baseline gap-2">
          <h3 className="text-lg font-bold text-amber-900">{word.word}</h3>
          {word.phonetic && (
            <span className="text-sm text-gray-600 italic">{word.phonetic}</span>
          )}
        </div>
        {word.audioUrl && (
          <div className="text-amber-600">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
            </svg>
          </div>
        )}
      </div>
      
      <div className="flex items-center gap-2 mb-3">
        <span className={`text-xs px-2 py-1 rounded-full border ${difficultyColors[word.difficulty]}`}>
          {translateDifficulty(word.difficulty)}
        </span>
        <span className="text-xs bg-white/50 text-gray-700 px-2 py-1 rounded-full">
          {translatePartOfSpeech(word.partOfSpeech)}
        </span>
      </div>
      
      <p className="text-sm text-gray-700 line-clamp-2">
        {word.definitionJa || word.definition}
      </p>
    </div>
  );
}