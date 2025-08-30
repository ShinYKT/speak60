/**
 * Client-side phrase data management utilities
 */

import { Phrase } from '@/types';
import { normalizeAudioUrl } from './audio';

// Cache for phrases data
let phrasesCache: { phrases: Phrase[] } | null = null;

// Load phrases data from API
async function getPhrasesData(): Promise<{ phrases: Phrase[] }> {
  if (phrasesCache) {
    return phrasesCache;
  }
  
  try {
    const response = await fetch('/api/phrases');
    if (!response.ok) {
      throw new Error('Failed to fetch phrases');
    }
    const data = await response.json();
    // Extract phrases array from comprehensive dataset
    const phrasesArray = data.phrases || [];
    phrasesCache = { phrases: phrasesArray };
    return phrasesCache;
  } catch (error) {
    console.error('Error fetching phrases:', error);
    // Fallback to empty data
    return { phrases: [] };
  }
}

/**
 * Get all phrases with normalized audio URLs
 */
export async function getAllPhrases(): Promise<Phrase[]> {
  const phrasesData = await getPhrasesData();
  return phrasesData.phrases.map((phrase: Phrase) => ({
    ...phrase,
    audioUrl: normalizeAudioUrl(phrase.audioUrl)
  }));
}

/**
 * Get phrase by day index (1-based)
 */
export async function getPhraseByDay(dayIndex: number): Promise<Phrase | null> {
  const phrasesData = await getPhrasesData();
  const phrase = phrasesData.phrases.find((p: Phrase) => p.dayIndex === dayIndex);
  if (!phrase) return null;
  
  return {
    ...phrase,
    audioUrl: normalizeAudioUrl(phrase.audioUrl)
  };
}

/**
 * Get phrase by ID
 */
export async function getPhraseById(id: string): Promise<Phrase | null> {
  const phrasesData = await getPhrasesData();
  const phrase = phrasesData.phrases.find((p: Phrase) => p.id === id);
  if (!phrase) return null;
  
  return {
    ...phrase,
    audioUrl: normalizeAudioUrl(phrase.audioUrl)
  };
}

/**
 * Get today's phrase (based on current date)
 */
export async function getTodaysPhrase(): Promise<Phrase | null> {
  // Simple implementation: use day of month % 30 + 1
  const today = new Date();
  const dayIndex = (today.getDate() % 30) + 1;
  
  return await getPhraseByDay(dayIndex);
}

/**
 * Get phrases by difficulty level
 */
export async function getPhrasesByDifficulty(difficulty: number): Promise<Phrase[]> {
  const phrasesData = await getPhrasesData();
  return phrasesData.phrases
    .filter((p: Phrase) => p.difficulty === difficulty)
    .map((phrase: Phrase) => ({
      ...phrase,
      audioUrl: normalizeAudioUrl(phrase.audioUrl)
    }));
}

/**
 * Get phrases by category
 */
export async function getPhrasesByCategory(category: string): Promise<Phrase[]> {
  const phrasesData = await getPhrasesData();
  return phrasesData.phrases
    .filter((p: Phrase) => p.category === category)
    .map((phrase: Phrase) => ({
      ...phrase,
      audioUrl: normalizeAudioUrl(phrase.audioUrl)
    }));
}

/**
 * Get random phrase
 */
export async function getRandomPhrase(): Promise<Phrase> {
  const phrases = await getAllPhrases();
  const randomIndex = Math.floor(Math.random() * phrases.length);
  return phrases[randomIndex];
}

/**
 * Search phrases by text content
 */
export async function searchPhrases(query: string): Promise<Phrase[]> {
  const phrasesData = await getPhrasesData();
  const lowercaseQuery = query.toLowerCase();
  
  return phrasesData.phrases
    .filter((phrase: Phrase) => 
      phrase.text.toLowerCase().includes(lowercaseQuery) ||
      phrase.japanese.toLowerCase().includes(lowercaseQuery)
    )
    .map((phrase: Phrase) => ({
      ...phrase,
      audioUrl: normalizeAudioUrl(phrase.audioUrl)
    }));
}