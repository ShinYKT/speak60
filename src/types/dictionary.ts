export interface Phonetic {
  text?: string;
  audio?: string;
  sourceUrl?: string;
  license?: {
    name: string;
    url: string;
  };
}

export interface Definition {
  definition: string;
  synonyms: string[];
  antonyms: string[];
  example?: string;
}

export interface Meaning {
  partOfSpeech: string;
  definitions: Definition[];
  synonyms: string[];
  antonyms: string[];
}

export interface DictionaryEntry {
  word: string;
  phonetic?: string;
  phonetics: Phonetic[];
  meanings: Meaning[];
  license?: {
    name: string;
    url: string;
  };
  sourceUrls?: string[];
}

export interface VocabularyWord {
  id: string;
  word: string;
  definition: string;
  partOfSpeech: string;
  phonetic?: string;
  audioUrl?: string;
  example?: string;
  synonyms: string[];
  antonyms: string[];
  addedAt: Date;
  lastReviewed?: Date;
  reviewCount: number;
  mastered: boolean;
}

export interface VocabularyList {
  id: string;
  name: string;
  description?: string;
  words: VocabularyWord[];
  createdAt: Date;
  updatedAt: Date;
}