/**
 * Phrase data management utilities - Database version
 */

import { Phrase } from '@/types';
import { normalizeAudioUrl } from './audio';
import { DatabaseService } from './database';

const db = new DatabaseService();

// Transform database phrase to client Phrase type
function transformDbPhrase(dbPhrase: any): Phrase {
  return {
    id: dbPhrase.id,
    dayIndex: dbPhrase.day_index,
    text: dbPhrase.text,
    jp: dbPhrase.japanese,
    japanese: dbPhrase.japanese,
    pronunciation: dbPhrase.pronunciation,
    tips: dbPhrase.tips,
    category: dbPhrase.category,
    difficulty: dbPhrase.difficulty,
    level: dbPhrase.level,
    theme: dbPhrase.theme,
    voice: dbPhrase.voice,
    audioUrl: generateAudioUrl(dbPhrase.id, dbPhrase.voice),
    wordCount: dbPhrase.word_count,
    estimatedDuration: dbPhrase.estimated_duration
  };
}

// Generate audio URL based on phrase ID and voice
function generateAudioUrl(phraseId: string, voice: string): string {
  // Extract day number from phraseId (e.g., "day001" -> "001")
  const dayMatch = phraseId.match(/day(\d+)/);
  const dayNum = dayMatch ? dayMatch[1].padStart(3, '0') : '001';
  
  // Use the CDN pattern from the original system
  return normalizeAudioUrl(`/v1/en-us/female/ph${dayNum}.opus`);
}

/**
 * Get all phrases with normalized audio URLs
 */
export async function getAllPhrases(limit?: number, offset?: number): Promise<Phrase[]> {
  try {
    const dbPhrases = await db.getAllPhrases(limit, offset);
    return dbPhrases.map(transformDbPhrase);
  } catch (error) {
    console.error('Error fetching all phrases:', error);
    return [];
  }
}

/**
 * Get phrase by day index (1-based)
 */
export async function getPhraseByDay(dayIndex: number): Promise<Phrase | null> {
  try {
    const dbPhrase = await db.getPhraseByDay(dayIndex);
    if (!dbPhrase) return null;
    
    return transformDbPhrase(dbPhrase);
  } catch (error) {
    console.error('Error fetching phrase by day:', error);
    return null;
  }
}

/**
 * Get phrase by ID (for backward compatibility)
 */
export async function getPhraseById(id: string): Promise<Phrase | null> {
  try {
    // Extract day index from ID (e.g., "day001" -> 1)
    const dayMatch = id.match(/day(\d+)/);
    if (!dayMatch) return null;
    
    const dayIndex = parseInt(dayMatch[1], 10);
    return await getPhraseByDay(dayIndex);
  } catch (error) {
    console.error('Error fetching phrase by ID:', error);
    return null;
  }
}

/**
 * Get today's phrase (based on current date)
 */
export async function getTodaysPhrase(): Promise<Phrase | null> {
  // Simple implementation: use day of month % 365 + 1
  const today = new Date();
  const dayIndex = (today.getDate() % 365) + 1;
  
  return await getPhraseByDay(dayIndex);
}

/**
 * Get phrases by difficulty level
 */
export async function getPhrasesByDifficulty(difficulty: number): Promise<Phrase[]> {
  try {
    const allPhrases = await db.getAllPhrases();
    return allPhrases
      .filter(p => p.difficulty === difficulty)
      .map(transformDbPhrase);
  } catch (error) {
    console.error('Error fetching phrases by difficulty:', error);
    return [];
  }
}

/**
 * Get phrases by category
 */
export async function getPhrasesByCategory(category: string): Promise<Phrase[]> {
  try {
    const dbPhrases = await db.getPhrasesByCategory(category);
    return dbPhrases.map(transformDbPhrase);
  } catch (error) {
    console.error('Error fetching phrases by category:', error);
    return [];
  }
}

/**
 * Get random phrase
 */
export async function getRandomPhrase(): Promise<Phrase | null> {
  try {
    // Get a random day between 1-365
    const randomDay = Math.floor(Math.random() * 365) + 1;
    return await getPhraseByDay(randomDay);
  } catch (error) {
    console.error('Error fetching random phrase:', error);
    return null;
  }
}

/**
 * Search phrases by text content
 */
export async function searchPhrases(query: string): Promise<Phrase[]> {
  try {
    const dbResults = await db.searchPhrases(query);
    return dbResults.map(transformDbPhrase);
  } catch (error) {
    console.error('Error searching phrases:', error);
    return [];
  }
}

/**
 * Get phrase categories
 */
export async function getPhraseCategories() {
  try {
    return await db.getPhraseCategories();
  } catch (error) {
    console.error('Error fetching phrase categories:', error);
    return [];
  }
}

/**
 * Update phrase statistics (for learning analytics)
 */
export async function updatePhraseStatistics(params: {
  phraseId: string;
  score: number;
  completionTime: number;
  wasSkipped?: boolean;
}) {
  try {
    await db.updatePhraseStatistics(params);
  } catch (error) {
    console.error('Error updating phrase statistics:', error);
  }
}