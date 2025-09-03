import { DictionaryEntry } from '@/types/dictionary';

const DICTIONARY_API_BASE = 'https://api.dictionaryapi.dev/api/v2/entries/en';

export class DictionaryAPIError extends Error {
  constructor(message: string, public statusCode?: number) {
    super(message);
    this.name = 'DictionaryAPIError';
  }
}

export async function fetchWordDefinition(word: string): Promise<DictionaryEntry[]> {
  try {
    const response = await fetch(`${DICTIONARY_API_BASE}/${encodeURIComponent(word)}`);
    
    if (!response.ok) {
      if (response.status === 404) {
        throw new DictionaryAPIError(`Word "${word}" not found`, 404);
      }
      throw new DictionaryAPIError(`Failed to fetch definition: ${response.statusText}`, response.status);
    }
    
    const data = await response.json();
    return data as DictionaryEntry[];
  } catch (error) {
    if (error instanceof DictionaryAPIError) {
      throw error;
    }
    throw new DictionaryAPIError(`Network error: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export function extractPrimaryDefinition(entries: DictionaryEntry[]): {
  definition: string;
  partOfSpeech: string;
  phonetic?: string;
  audioUrl?: string;
  example?: string;
  synonyms: string[];
  antonyms: string[];
} | null {
  if (!entries || entries.length === 0) return null;
  
  const entry = entries[0];
  const primaryMeaning = entry.meanings[0];
  const primaryDefinition = primaryMeaning?.definitions[0];
  
  if (!primaryDefinition) return null;
  
  // Find the first available audio URL
  const audioUrl = entry.phonetics.find(p => p.audio)?.audio;
  
  // Get phonetic text (prefer the one with audio)
  const phoneticWithAudio = entry.phonetics.find(p => p.audio && p.text);
  const phonetic = phoneticWithAudio?.text || entry.phonetic || entry.phonetics[0]?.text;
  
  return {
    definition: primaryDefinition.definition,
    partOfSpeech: primaryMeaning.partOfSpeech,
    phonetic,
    audioUrl,
    example: primaryDefinition.example,
    synonyms: [...new Set([
      ...primaryDefinition.synonyms,
      ...primaryMeaning.synonyms
    ])].slice(0, 5),
    antonyms: [...new Set([
      ...primaryDefinition.antonyms,
      ...primaryMeaning.antonyms
    ])].slice(0, 5)
  };
}

export async function searchWord(word: string) {
  try {
    const entries = await fetchWordDefinition(word);
    const primaryDef = extractPrimaryDefinition(entries);
    
    if (!primaryDef) {
      throw new DictionaryAPIError(`No definition found for "${word}"`, 404);
    }
    
    return {
      word,
      ...primaryDef,
      allEntries: entries // Include all entries for advanced users
    };
  } catch (error) {
    throw error;
  }
}