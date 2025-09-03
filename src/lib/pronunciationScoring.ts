import { ScoringResult, Phrase } from '@/types'

interface STTResult {
  transcript: string
  confidence: number
  words?: Array<{
    word: string
    startTime: number
    endTime: number
    confidence: number
  }>
}

interface WordMatch {
  target: string
  spoken: string
  match: 'perfect' | 'good' | 'partial' | 'missing'
  score: number
}

// Main pronunciation scoring function
export async function scorePronunciation(
  audioBuffer: Buffer,
  sttResult: STTResult,
  targetPhrase: Phrase,
  audioDuration: number
): Promise<ScoringResult> {
  // 1. Word Accuracy Scoring (40 points max)
  const wordAccuracy = calculateWordAccuracy(sttResult.transcript, targetPhrase.text)
  
  // 2. Pronunciation Scoring (30 points max)  
  const pronunciationScore = calculatePronunciationScore(sttResult, targetPhrase)
  
  // 3. Intonation Scoring (20 points max)
  const intonationScoreResult = await calculateIntonationScore(audioBuffer, targetPhrase)
  
  // 4. Pace Scoring (10 points max)
  const paceScore = calculatePaceScore(audioDuration, targetPhrase.wpmTarget, targetPhrase.text)
  
  // Generate token-level feedback
  const tokens = generateTokenFeedback(sttResult.transcript, targetPhrase.text)
  
  // Generate improvement suggestions
  const highlights = generateImprovementHighlights(
    sttResult,
    targetPhrase,
    wordAccuracy,
    pronunciationScore
  )
  
  return {
    total: wordAccuracy.score + pronunciationScore.score + intonationScoreResult.score + paceScore.score,
    words: wordAccuracy.score,
    pron: pronunciationScore.score,
    intonation: intonationScoreResult.score,
    pace: paceScore.score,
    tokens,
    highlights,
    details: {
      intonation: intonationScoreResult.details
    }
  }
}

// 1. Word Accuracy - Compare transcribed text with target using WER (Word Error Rate)
function calculateWordAccuracy(transcript: string, target: string): { score: number, matches: WordMatch[] } {
  const transcriptWords = normalizeText(transcript).split(' ').filter(w => w.length > 0)
  const targetWords = normalizeText(target).split(' ').filter(w => w.length > 0)
  
  // Simple word matching (in production, use more sophisticated alignment)
  const matches: WordMatch[] = []
  let correctWords = 0
  
  for (let i = 0; i < Math.max(transcriptWords.length, targetWords.length); i++) {
    const targetWord = targetWords[i] || ''
    const spokenWord = transcriptWords[i] || ''
    
    let match: WordMatch
    
    if (targetWord === spokenWord) {
      match = { target: targetWord, spoken: spokenWord, match: 'perfect', score: 1 }
      correctWords++
    } else if (targetWord && spokenWord && calculateWordSimilarity(targetWord, spokenWord) > 0.7) {
      match = { target: targetWord, spoken: spokenWord, match: 'good', score: 0.8 }
      correctWords += 0.8
    } else if (targetWord && spokenWord && calculateWordSimilarity(targetWord, spokenWord) > 0.4) {
      match = { target: targetWord, spoken: spokenWord, match: 'partial', score: 0.4 }
      correctWords += 0.4
    } else {
      match = { target: targetWord, spoken: spokenWord, match: 'missing', score: 0 }
    }
    
    matches.push(match)
  }
  
  // Calculate score out of 40 points
  const accuracy = targetWords.length > 0 ? correctWords / targetWords.length : 0
  const score = Math.round(accuracy * 40)
  
  return { score, matches }
}

// 2. Pronunciation Scoring - Based on confidence and target phonemes
function calculatePronunciationScore(sttResult: STTResult, targetPhrase: Phrase): { score: number } {
  const baseConfidence = sttResult.confidence || 0
  const wordConfidences = sttResult.words?.map(w => w.confidence) || []
  
  // Average confidence across all words
  const avgWordConfidence = wordConfidences.length > 0 
    ? wordConfidences.reduce((sum, conf) => sum + conf, 0) / wordConfidences.length
    : baseConfidence
  
  // Target phonemes bonus (if user hit specific pronunciation targets)
  let targetBonus = 0
  if (targetPhrase.targets.length > 0) {
    // Simple heuristic: if confidence is high for words containing target phonemes
    // In production, this would use more sophisticated phoneme analysis
    targetBonus = avgWordConfidence > 0.8 ? 5 : 0
  }
  
  // Calculate score out of 30 points
  const baseScore = Math.round(avgWordConfidence * 25)
  const score = Math.min(30, baseScore + targetBonus)
  
  return { score }
}

import { analyzeIntonation, IntonationResult } from './intonationService';

// (中略)

// 3. Intonation Scoring - Now using Azure AI Speech
async function calculateIntonationScore(audioBuffer: Buffer, targetPhrase: Phrase): Promise<{ score: number; details: IntonationResult | null }> {
  try {
    const intonationResult = await analyzeIntonation(audioBuffer, targetPhrase.text);
    if (intonationResult) {
      // ProsodyScore is the main indicator for intonation, rhythm, and stress.
      // We can weigh it higher. Let's say it accounts for 80% of the score.
      const prosodyComponent = intonationResult.prosodyScore * 0.8;
      // Other scores like fluency and accuracy can contribute to the remaining 20%.
      const otherComponents = ((intonationResult.fluencyScore + intonationResult.accuracyScore) / 2) * 0.2;
      
      const finalScore = (prosodyComponent + otherComponents) * (20 / 100); // Scale to 20 points
      
      return { score: Math.round(finalScore), details: intonationResult };
    }
  } catch (error) {
    console.error("Intonation analysis failed:", error);
  }
  
  // Fallback score if API fails
  return { score: 0, details: null };
}


// 4. Pace Scoring - Compare speaking rate with target WPM
function calculatePaceScore(audioDuration: number, targetWPM: number, targetText: string): { score: number } {
  const wordCount = targetText.split(' ').length
  const actualWPM = (wordCount / audioDuration) * 60
  
  // Calculate pace difference
  const paceRatio = actualWPM / targetWPM
  
  let paceScore = 0
  
  if (paceRatio >= 0.8 && paceRatio <= 1.2) {
    // Within 20% of target - excellent pace
    paceScore = 10
  } else if (paceRatio >= 0.6 && paceRatio <= 1.4) {
    // Within 40% of target - good pace  
    paceScore = 7 + Math.random() * 2
  } else if (paceRatio >= 0.4 && paceRatio <= 1.6) {
    // Within 60% of target - acceptable pace
    paceScore = 4 + Math.random() * 3
  } else {
    // Outside acceptable range - needs work
    paceScore = 1 + Math.random() * 3
  }
  
  return { score: Math.round(paceScore) }
}

// Generate word-level feedback tokens
function generateTokenFeedback(transcript: string, target: string) {
  const transcriptWords = normalizeText(transcript).split(' ').filter(w => w.length > 0)
  const targetWords = normalizeText(target).split(' ').filter(w => w.length > 0)
  
  const tokens: Array<{
    text: string
    startMs: number
    endMs: number 
    label: string
  }> = []
  
  let timeOffset = 0
  const avgWordDuration = 600 // 600ms average per word
  
  for (let i = 0; i < Math.max(transcriptWords.length, targetWords.length); i++) {
    const targetWord = targetWords[i] || ''
    const spokenWord = transcriptWords[i] || ''
    const wordToShow = targetWord || spokenWord
    
    let label = 'good'
    
    if (targetWord === spokenWord) {
      label = 'good' // Perfect match
    } else if (targetWord && spokenWord) {
      const similarity = calculateWordSimilarity(targetWord, spokenWord)
      if (similarity > 0.7) {
        label = 'good'
      } else if (similarity > 0.4) {
        label = 'warn'  
      } else {
        label = 'bad'
      }
    } else {
      label = 'bad' // Missing or extra word
    }
    
    tokens.push({
      text: wordToShow,
      startMs: timeOffset,
      endMs: timeOffset + avgWordDuration,
      label
    })
    
    timeOffset += avgWordDuration + 100 // 100ms pause between words
  }
  
  return tokens
}

// Generate improvement suggestions
function generateImprovementHighlights(
  sttResult: STTResult,
  targetPhrase: Phrase,
  wordAccuracy: { score: number, matches: WordMatch[] },
  pronunciationScore: { score: number }
) {
  const highlights: Array<{ word: string, reason: string }> = []
  
  // Find words that need improvement
  wordAccuracy.matches.forEach(match => {
    if (match.match === 'partial' || match.match === 'missing') {
      let reason = ''
      
      if (match.match === 'missing') {
        reason = '単語が聞き取れませんでした'
      } else {
        // Check if word contains target phonemes
        const hasTargetPhoneme = targetPhrase.targets.some(target => 
          match.target.toLowerCase().includes(target.replace(/[\/\[\]]/g, ''))
        )
        
        if (hasTargetPhoneme) {
          const phoneme = targetPhrase.targets.find(target =>
            match.target.toLowerCase().includes(target.replace(/[\/\[\]]/g, ''))
          )
          reason = `${phoneme}音に注意してください`
        } else {
          reason = 'より明確に発音してください'
        }
      }
      
      if (reason) {
        highlights.push({
          word: match.target,
          reason
        })
      }
    }
  })
  
  return highlights.slice(0, 3) // Limit to 3 suggestions
}

// Helper functions
function normalizeText(text: string): string {
  return text.toLowerCase()
    .replace(/[.,!?;:]/g, '') // Remove punctuation
    .replace(/\s+/g, ' ') // Normalize whitespace
    .trim()
}

function calculateWordSimilarity(word1: string, word2: string): number {
  // Simple Levenshtein distance-based similarity
  const longer = word1.length > word2.length ? word1 : word2
  const shorter = word1.length > word2.length ? word2 : word1
  
  if (longer.length === 0) return 1.0
  
  const distance = levenshteinDistance(longer, shorter)
  return (longer.length - distance) / longer.length
}

function levenshteinDistance(str1: string, str2: string): number {
  const matrix = Array(str2.length + 1).fill(null).map(() => Array(str1.length + 1).fill(null))
  
  for (let i = 0; i <= str1.length; i++) matrix[0][i] = i
  for (let j = 0; j <= str2.length; j++) matrix[j][0] = j
  
  for (let j = 1; j <= str2.length; j++) {
    for (let i = 1; i <= str1.length; i++) {
      const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1
      matrix[j][i] = Math.min(
        matrix[j][i - 1] + 1,
        matrix[j - 1][i] + 1,
        matrix[j - 1][i - 1] + indicator
      )
    }
  }
  
  return matrix[str2.length][str1.length]
}