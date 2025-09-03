// NGSL (New General Service List) data processing utilities
// For checking if words should be tagged as "必須単語2800"

import fs from 'fs'
import path from 'path'

// NGSL word data interface
export interface NGSLWord {
  lemma: string
  sfiRank: number
  sfi: number
  adjustedFrequency: number
}

// Cache for NGSL words set for fast lookup
let ngslWordsCache: Set<string> | null = null

// Load NGSL words from CSV file
export async function loadNGSLWords(): Promise<NGSLWord[]> {
  try {
    const csvPath = path.join(process.cwd(), 'data/NGSL_1.2_stats.csv')
    const fileContent = fs.readFileSync(csvPath, 'utf-8')
    
    const lines = fileContent.split('\n')
    const words: NGSLWord[] = []
    
    // Skip header row
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim()
      if (!line) continue
      
      const [lemma, sfiRank, sfi, adjustedFrequency] = line.split(',')
      
      if (lemma && sfiRank && sfi && adjustedFrequency) {
        words.push({
          lemma: lemma.toLowerCase().trim(),
          sfiRank: parseInt(sfiRank),
          sfi: parseFloat(sfi),
          adjustedFrequency: parseFloat(adjustedFrequency)
        })
      }
    }
    
    return words
  } catch (error) {
    console.error('Error loading NGSL data:', error)
    return []
  }
}

// Get NGSL words as a Set for fast lookup
export async function getNGSLWordsSet(): Promise<Set<string>> {
  if (ngslWordsCache) {
    return ngslWordsCache
  }
  
  const words = await loadNGSLWords()
  ngslWordsCache = new Set(words.map(w => w.lemma))
  return ngslWordsCache
}

// Check if a word is in the NGSL 2800 list
export async function isNGSLWord(word: string): Promise<boolean> {
  const ngslWords = await getNGSLWordsSet()
  return ngslWords.has(word.toLowerCase().trim())
}

// Get word's NGSL rank if it exists
export async function getNGSLRank(word: string): Promise<number | null> {
  const words = await loadNGSLWords()
  const found = words.find(w => w.lemma === word.toLowerCase().trim())
  return found ? found.sfiRank : null
}

// Get top N NGSL words
export async function getTopNGSLWords(n: number = 2800): Promise<string[]> {
  const words = await loadNGSLWords()
  return words
    .slice(0, n)
    .map(w => w.lemma)
}

// Statistics about NGSL data
export async function getNGSLStats() {
  const words = await loadNGSLWords()
  
  return {
    totalWords: words.length,
    topWord: words[0]?.lemma || '',
    averageFrequency: words.reduce((sum, w) => sum + w.adjustedFrequency, 0) / words.length,
    frequencyRange: {
      min: Math.min(...words.map(w => w.adjustedFrequency)),
      max: Math.max(...words.map(w => w.adjustedFrequency))
    }
  }
}