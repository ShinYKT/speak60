// Migration utilities for vocabulary data from JSON to Supabase
import { createBrowserClient } from '@supabase/ssr'
import { 
  LegacyVocabularyWord, 
  VocabularyWord, 
  VocabularyMeaning,
  VocabularyCategory,
  CEFRLevel,
  VocabularySource,
  VocabularyTag,
  legacyToNewVocabulary 
} from '@/types/vocabulary'
import { isNGSLWord } from './ngsl-data'

const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

// Enhanced categorization using word analysis
export function enhancedCategorization(
  word: string, 
  partOfSpeech: string, 
  definition: string
): {
  category: VocabularyCategory;
  difficulty: CEFRLevel;
  syllableCount: number;
} {
  const lowerWord = word.toLowerCase()
  const lowerDef = definition.toLowerCase()
  
  // Calculate syllable count
  const syllableCount = countSyllables(word)
  
  // Determine category with enhanced logic
  let category: VocabularyCategory = VocabularyCategory.BASIC
  
  // Basic function words
  if (['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'is', 'are', 'was', 'were'].includes(lowerWord)) {
    category = VocabularyCategory.BASIC
  }
  
  // Emotions and psychological states
  else if (
    lowerDef.includes('feeling') || lowerDef.includes('emotion') || lowerDef.includes('mood') ||
    ['happy', 'sad', 'angry', 'excited', 'worried', 'calm', 'nervous', 'proud', 'love', 'hate', 'fear', 'joy', 'surprise'].includes(lowerWord) ||
    lowerDef.includes('emotional') || lowerDef.includes('mental state')
  ) {
    category = VocabularyCategory.EMOTIONS
  }
  
  // Actions and verbs
  else if (
    partOfSpeech === 'verb' || 
    lowerDef.includes('to move') || lowerDef.includes('to do') || lowerDef.includes('action') ||
    lowerDef.includes('activity') || lowerDef.includes('perform') || lowerDef.includes('execute')
  ) {
    category = VocabularyCategory.ACTIONS
  }
  
  // Physical descriptions and adjectives
  else if (
    partOfSpeech === 'adjective' || 
    lowerDef.includes('characteristic') || lowerDef.includes('quality') || lowerDef.includes('appearance') ||
    lowerDef.includes('size') || lowerDef.includes('color') || lowerDef.includes('shape') ||
    ['big', 'small', 'tall', 'short', 'beautiful', 'ugly', 'fast', 'slow', 'hot', 'cold'].includes(lowerWord)
  ) {
    category = VocabularyCategory.DESCRIPTIONS
  }
  
  // Time and space
  else if (
    lowerDef.includes('time') || lowerDef.includes('when') || lowerDef.includes('duration') ||
    lowerDef.includes('space') || lowerDef.includes('location') || lowerDef.includes('place') ||
    ['time', 'hour', 'day', 'week', 'month', 'year', 'moment', 'second', 'minute', 'here', 'there', 'where', 'up', 'down'].includes(lowerWord)
  ) {
    category = VocabularyCategory.TIME_SPACE
  }
  
  // Food and drink
  else if (
    lowerDef.includes('food') || lowerDef.includes('eat') || lowerDef.includes('drink') || lowerDef.includes('meal') ||
    lowerDef.includes('taste') || lowerDef.includes('cook') || lowerDef.includes('kitchen') ||
    ['bread', 'water', 'coffee', 'tea', 'apple', 'meat', 'rice', 'milk', 'sugar', 'salt'].includes(lowerWord)
  ) {
    category = VocabularyCategory.FOOD
  }
  
  // Home and family life
  else if (
    lowerDef.includes('home') || lowerDef.includes('house') || lowerDef.includes('family') ||
    lowerDef.includes('room') || lowerDef.includes('furniture') || lowerDef.includes('domestic') ||
    ['home', 'house', 'room', 'bed', 'table', 'chair', 'door', 'window', 'family', 'mother', 'father'].includes(lowerWord)
  ) {
    category = VocabularyCategory.HOME
  }
  
  // Work and education
  else if (
    lowerDef.includes('work') || lowerDef.includes('job') || lowerDef.includes('study') || lowerDef.includes('learn') ||
    lowerDef.includes('school') || lowerDef.includes('business') || lowerDef.includes('office') ||
    ['work', 'job', 'school', 'teacher', 'student', 'book', 'paper', 'computer', 'meeting'].includes(lowerWord)
  ) {
    category = VocabularyCategory.WORK
  }
  
  // Nature and environment
  else if (
    lowerDef.includes('nature') || lowerDef.includes('animal') || lowerDef.includes('plant') ||
    lowerDef.includes('weather') || lowerDef.includes('environment') || lowerDef.includes('natural') ||
    ['tree', 'flower', 'animal', 'bird', 'dog', 'cat', 'rain', 'sun', 'wind', 'sea', 'mountain'].includes(lowerWord)
  ) {
    category = VocabularyCategory.NATURE
  }
  
  // People and relationships
  else if (
    lowerDef.includes('person') || lowerDef.includes('people') || lowerDef.includes('individual') ||
    lowerDef.includes('relationship') || lowerDef.includes('social') ||
    ['man', 'woman', 'child', 'person', 'people', 'friend', 'family', 'group', 'team'].includes(lowerWord)
  ) {
    category = VocabularyCategory.PEOPLE
  }
  
  // Society and culture
  else if (
    lowerDef.includes('society') || lowerDef.includes('culture') || lowerDef.includes('government') ||
    lowerDef.includes('law') || lowerDef.includes('politics') || lowerDef.includes('community') ||
    ['country', 'city', 'government', 'law', 'culture', 'society', 'community', 'public'].includes(lowerWord)
  ) {
    category = VocabularyCategory.SOCIETY
  }
  
  // Physical objects (default for nouns)
  else if (partOfSpeech === 'noun') {
    category = VocabularyCategory.THINGS
  }
  
  // Determine CEFR difficulty level
  const wordLength = word.length
  const defLength = definition.length
  
  let difficulty: CEFRLevel = CEFRLevel.A2
  
  // A1 - Most basic words
  if (
    wordLength <= 4 && 
    defLength <= 50 && 
    syllableCount <= 2 &&
    ['the', 'a', 'is', 'and', 'to', 'of', 'in', 'it', 'you', 'that', 'he', 'was', 'for', 'on', 'are', 'as', 'with', 'his', 'they', 'I', 'at', 'be', 'this', 'have', 'from', 'or', 'one', 'had', 'by', 'word', 'but', 'not', 'what', 'all', 'were', 'we', 'when', 'your', 'can', 'said', 'there', 'each', 'which', 'she', 'do', 'how', 'their', 'if'].includes(lowerWord)
  ) {
    difficulty = CEFRLevel.A1
  }
  
  // A2 - Basic everyday vocabulary
  else if (
    wordLength <= 6 && 
    defLength <= 80 && 
    syllableCount <= 3
  ) {
    difficulty = CEFRLevel.A2
  }
  
  // B1 - Intermediate vocabulary
  else if (
    wordLength <= 8 && 
    defLength <= 120 && 
    syllableCount <= 4
  ) {
    difficulty = CEFRLevel.B1
  }
  
  // B2 - Upper intermediate
  else if (
    wordLength <= 10 && 
    defLength <= 150 && 
    syllableCount <= 5
  ) {
    difficulty = CEFRLevel.B2
  }
  
  // C1 - Advanced
  else if (
    wordLength <= 12 && 
    defLength <= 200 && 
    syllableCount <= 6
  ) {
    difficulty = CEFRLevel.C1
  }
  
  // C2 - Proficiency level
  else {
    difficulty = CEFRLevel.C2
  }
  
  return {
    category,
    difficulty,
    syllableCount
  }
}

// Enhanced syllable counter
function countSyllables(word: string): number {
  if (!word) return 1
  
  word = word.toLowerCase()
  
  // Count vowel groups
  const vowels = 'aeiouyAEIOUY'
  let count = 0
  let previousWasVowel = false
  
  for (let i = 0; i < word.length; i++) {
    const isVowel = vowels.includes(word[i])
    if (isVowel && !previousWasVowel) {
      count++
    }
    previousWasVowel = isVowel
  }
  
  // Adjust for common patterns
  if (word.endsWith('e') && count > 1) count--
  if (word.endsWith('le') && count > 1) count++
  if (word.includes('tion') || word.includes('sion')) count++
  
  return Math.max(1, count)
}

// Migration functions
export async function migrateVocabularyToSupabase(legacyWords: LegacyVocabularyWord[]): Promise<{
  success: boolean;
  migratedCount: number;
  errors: string[];
}> {
  const errors: string[] = []
  let migratedCount = 0
  
  try {
    for (const legacyWord of legacyWords) {
      try {
        // Convert legacy word with enhanced categorization
        const baseWord = legacyToNewVocabulary(legacyWord)
        
        // Apply enhanced categorization
        const enhanced = enhancedCategorization(
          baseWord.word, 
          baseWord.partOfSpeech, 
          baseWord.definition
        )
        
        const enhancedWord: Omit<VocabularyWord, 'id' | 'createdAt' | 'updatedAt'> = {
          ...baseWord,
          category: enhanced.category,
          difficulty: enhanced.difficulty,
          syllableCount: enhanced.syllableCount,
          wordLength: baseWord.word.length,
          source: VocabularySource.GENERATED,
          isActive: true
        }
        
        // Insert main vocabulary record
        const { data: vocabData, error: vocabError } = await supabase
          .from('vocabulary')
          .insert({
            word: enhancedWord.word,
            phonetic: enhancedWord.phonetic,
            audio_url: enhancedWord.audioUrl,
            part_of_speech: enhancedWord.partOfSpeech,
            definition: enhancedWord.definition,
            definition_ja: enhancedWord.definitionJa,
            example: enhancedWord.example,
            example_ja: enhancedWord.exampleJa,
            category: enhancedWord.category,
            difficulty: enhancedWord.difficulty,
            syllable_count: enhancedWord.syllableCount,
            source: enhancedWord.source,
            synonyms: enhancedWord.synonyms || [],
            antonyms: enhancedWord.antonyms || []
          })
          .select()
          .single()
        
        if (vocabError) {
          errors.push(`Failed to insert ${enhancedWord.word}: ${vocabError.message}`)
          continue
        }
        
        // Insert additional meanings if they exist
        if (baseWord.allMeanings && baseWord.allMeanings.length > 0) {
          const meanings = baseWord.allMeanings.map(meaning => ({
            vocabulary_id: vocabData.id,
            part_of_speech: meaning.partOfSpeech,
            definition: meaning.definition,
            definition_ja: meaning.definitionJa,
            example: meaning.example,
            example_ja: meaning.exampleJa,
            order_index: meaning.orderIndex
          }))
          
          const { error: meaningsError } = await supabase
            .from('vocabulary_meanings')
            .insert(meanings)
          
          if (meaningsError) {
            errors.push(`Failed to insert meanings for ${enhancedWord.word}: ${meaningsError.message}`)
          }
        }
        
        // Auto-assign NGSL tag if word is in the NGSL 2800 list
        const isNGSL = await isNGSLWord(enhancedWord.word)
        if (isNGSL) {
          // Get the NGSL tag ID
          const { data: ngslTag } = await supabase
            .from('vocabulary_tags')
            .select('id')
            .eq('name', '必須単語2800')
            .single()
          
          if (ngslTag) {
            const { error: tagError } = await supabase
              .from('vocabulary_word_tags')
              .insert({
                vocabulary_id: vocabData.id,
                tag_id: ngslTag.id
              })
            
            if (tagError) {
              errors.push(`Failed to assign NGSL tag for ${enhancedWord.word}: ${tagError.message}`)
            }
          }
        }
        
        migratedCount++
      } catch (error) {
        errors.push(`Error processing ${legacyWord.word}: ${error}`)
      }
    }
    
    return {
      success: errors.length === 0,
      migratedCount,
      errors
    }
  } catch (error) {
    return {
      success: false,
      migratedCount,
      errors: [...errors, `Migration failed: ${error}`]
    }
  }
}

// Load legacy data from JSON file
export async function loadLegacyVocabularyData(): Promise<LegacyVocabularyWord[]> {
  try {
    const response = await fetch('/api/admin/vocabulary/legacy')
    if (!response.ok) {
      throw new Error('Failed to load legacy data')
    }
    return await response.json()
  } catch (error) {
    console.error('Error loading legacy data:', error)
    return []
  }
}

// Clear existing vocabulary data (for fresh migration)
export async function clearVocabularyData(): Promise<boolean> {
  try {
    // Delete word-tags relationships first (foreign key constraint)
    await supabase.from('vocabulary_word_tags').delete().neq('id', '')
    
    // Delete meanings (foreign key constraint)
    await supabase.from('vocabulary_meanings').delete().neq('id', '')
    
    // Delete vocabulary
    await supabase.from('vocabulary').delete().neq('id', '')
    
    return true
  } catch (error) {
    console.error('Error clearing vocabulary data:', error)
    return false
  }
}

// Get NGSL tag for auto-assignment
export async function getNGSLTag(): Promise<VocabularyTag | null> {
  try {
    const { data, error } = await supabase
      .from('vocabulary_tags')
      .select('*')
      .eq('name', '必須単語2800')
      .single()
    
    if (error) {
      console.error('Error getting NGSL tag:', error)
      return null
    }
    
    return data ? {
      id: data.id,
      name: data.name,
      nameJa: data.name_ja,
      description: data.description,
      descriptionJa: data.description_ja,
      color: data.color,
      isSystem: data.is_system,
      createdAt: data.created_at,
      updatedAt: data.updated_at
    } : null
  } catch (error) {
    console.error('Error fetching NGSL tag:', error)
    return null
  }
}

// Auto-assign NGSL tag to a word
export async function assignNGSLTag(wordId: string): Promise<boolean> {
  try {
    const ngslTag = await getNGSLTag()
    if (!ngslTag) return false
    
    const { error } = await supabase
      .from('vocabulary_word_tags')
      .insert({
        vocabulary_id: wordId,
        tag_id: ngslTag.id
      })
    
    if (error) {
      console.error('Error assigning NGSL tag:', error)
      return false
    }
    
    return true
  } catch (error) {
    console.error('Error in assignNGSLTag:', error)
    return false
  }
}