import { z } from 'zod'

// CEFR レベル
export const CEFRLevelSchema = z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'])
export type CEFRLevel = z.infer<typeof CEFRLevelSchema>

// カテゴリ
export const VocabularyCategorySchema = z.enum([
  'actions',
  'descriptions',
  'things',
  'people',
  'time_space',
  'emotions',
  'nature',
  'food',
  'home',
  'work',
  'society',
  'basic'
])
export type VocabularyCategory = z.infer<typeof VocabularyCategorySchema>

// 品詞
export const PartOfSpeechSchema = z.enum([
  'noun',
  'verb',
  'adjective',
  'adverb',
  'pronoun',
  'preposition',
  'conjunction',
  'interjection',
  'determiner',
  'auxiliary_verb',
  'modal_verb'
])
export type PartOfSpeech = z.infer<typeof PartOfSpeechSchema>

// コロケーションタイプ
export const CollocationTypeSchema = z.enum(['phrasal_verb', 'compound', 'pattern'])
export type CollocationType = z.infer<typeof CollocationTypeSchema>

// === AI生成データのスキーマ ===

// 1. Vocabulary基本情報
export const VocabularyBaseSchema = z.object({
  word: z.string().min(1).max(100).transform(s => s.toLowerCase()),
  word_japanese: z.string().min(1).max(200),
  phonetic: z.string().regex(/^\/.*\/$/).nullable().optional(),
  cefr: CEFRLevelSchema,
  primary_category: VocabularyCategorySchema
})
export type VocabularyBase = z.infer<typeof VocabularyBaseSchema>

// 2. 意味（Meanings）
export const MeaningSchema = z.object({
  part_of_speech: PartOfSpeechSchema,
  definition: z.string().min(1),
  definition_japanese: z.string().min(1),
  order_index: z.number().int().min(0)
})
export type Meaning = z.infer<typeof MeaningSchema>

export const MeaningsSchema = z.array(MeaningSchema).min(1).max(5)
export type Meanings = z.infer<typeof MeaningsSchema>

// 3. 例文（Examples）
export const ExampleSchema = z.object({
  meaning_index: z.number().int().min(0),
  english: z.string().min(1),
  japanese: z.string().min(1)
})
export type Example = z.infer<typeof ExampleSchema>

export const ExamplesSchema = z.array(ExampleSchema)
export type Examples = z.infer<typeof ExamplesSchema>

// 4. 類義語・対義語
export const SynonymsAntonymsSchema = z.object({
  synonyms: z.array(z.string().min(1).max(100)).max(5),
  antonyms: z.array(z.string().min(1).max(100)).max(3)
})
export type SynonymsAntonyms = z.infer<typeof SynonymsAntonymsSchema>

// 5. コロケーション
export const CollocationSchema = z.object({
  type: CollocationTypeSchema,
  value: z.string().min(1).max(200)
})
export type Collocation = z.infer<typeof CollocationSchema>

export const CollocationsSchema = z.array(CollocationSchema).max(5)
export type Collocations = z.infer<typeof CollocationsSchema>

// 6. 学習ノート
export const LearningNoteSchema = z.object({
  note: z.string().min(1).max(500)
})
export type LearningNote = z.infer<typeof LearningNoteSchema>

// === 統合データスキーマ ===

export const CompleteVocabularyDataSchema = z.object({
  base: VocabularyBaseSchema,
  meanings: MeaningsSchema,
  examples: ExamplesSchema,
  synonymsAntonyms: SynonymsAntonymsSchema,
  collocations: CollocationsSchema,
  learningNote: LearningNoteSchema
})
export type CompleteVocabularyData = z.infer<typeof CompleteVocabularyDataSchema>

// === バリデーション関数 ===

export function validateVocabularyBase(data: unknown): VocabularyBase | null {
  try {
    return VocabularyBaseSchema.parse(data)
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('Vocabulary base validation error:', error.errors)
    }
    return null
  }
}

export function validateMeanings(data: unknown): Meanings | null {
  try {
    return MeaningsSchema.parse(data)
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('Meanings validation error:', error.errors)
    }
    return null
  }
}

export function validateExamples(data: unknown): Examples | null {
  try {
    return ExamplesSchema.parse(data)
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('Examples validation error:', error.errors)
    }
    return null
  }
}

export function validateSynonymsAntonyms(data: unknown): SynonymsAntonyms | null {
  try {
    return SynonymsAntonymsSchema.parse(data)
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('Synonyms/Antonyms validation error:', error.errors)
    }
    return null
  }
}

export function validateCollocations(data: unknown): Collocations | null {
  try {
    return CollocationsSchema.parse(data)
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('Collocations validation error:', error.errors)
    }
    return null
  }
}

export function validateLearningNote(data: unknown): LearningNote | null {
  try {
    return LearningNoteSchema.parse(data)
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('Learning note validation error:', error.errors)
    }
    return null
  }
}

export function validateCompleteVocabularyData(data: unknown): CompleteVocabularyData | null {
  try {
    return CompleteVocabularyDataSchema.parse(data)
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('Complete vocabulary data validation error:', error.errors)
    }
    return null
  }
}

// === エラーメッセージ日本語化 ===

export function getJapaneseErrorMessage(error: z.ZodError): string {
  const messages = error.errors.map(e => {
    const field = e.path.join('.')
    const fieldName = translateFieldName(field)
    
    switch (e.code) {
      case 'too_small':
        return `${fieldName}は必須項目です`
      case 'too_big':
        return `${fieldName}が長すぎます`
      case 'invalid_type':
        return `${fieldName}の型が正しくありません`
      case 'invalid_enum_value':
        return `${fieldName}の値が許可されていません`
      case 'invalid_string':
        return `${fieldName}の形式が正しくありません`
      default:
        return `${fieldName}にエラーがあります`
    }
  })
  
  return messages.join('、')
}

function translateFieldName(field: string): string {
  const translations: Record<string, string> = {
    word: '単語',
    word_japanese: '日本語訳',
    phonetic: '発音記号',
    cefr: 'CEFRレベル',
    primary_category: 'カテゴリ',
    part_of_speech: '品詞',
    definition: '定義',
    definition_japanese: '日本語定義',
    order_index: '順序',
    meaning_index: '意味インデックス',
    english: '英語',
    japanese: '日本語',
    synonyms: '類義語',
    antonyms: '対義語',
    type: 'タイプ',
    value: '値',
    note: 'ノート'
  }
  
  return translations[field] || field
}