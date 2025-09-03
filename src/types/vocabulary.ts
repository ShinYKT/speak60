// New enhanced vocabulary system with CEFR, 12-category classification, and tag support

// Tag interface for flexible vocabulary classification
export interface VocabularyTag {
  id: string;
  name: string;
  description?: string;
  color: string; // HEX color for UI display
  is_system: boolean; // システムタグ（削除不可）
  created_at: string;
}

export enum VocabularyCategory {
  BASIC = 'basic',           // 基礎語彙（冠詞、前置詞等）
  ACTIONS = 'actions',       // 動作・行為
  EMOTIONS = 'emotions',     // 感情・心理
  DESCRIPTIONS = 'descriptions', // 形容・特徴
  TIME_SPACE = 'time_space', // 時間・空間
  PEOPLE = 'people',         // 人物・職業
  THINGS = 'things',         // 物・道具
  NATURE = 'nature',         // 自然・天候
  FOOD = 'food',            // 食物・飲料
  HOME = 'home',            // 家庭・生活
  WORK = 'work',            // 仕事・学習
  SOCIETY = 'society'       // 社会・文化
}

export enum CEFRLevel {
  A1 = 'A1',   // 初級前半（最重要500語）
  A2 = 'A2',   // 初級後半（基礎1000語）
  B1 = 'B1',   // 中級前半（日常2000語）
  B2 = 'B2',   // 中級後半（学術3000語）
  C1 = 'C1',   // 上級前半（専門4000語）
  C2 = 'C2'    // 上級後半（高度語彙）
}

export enum VocabularySource {
  MANUAL = 'manual',     // 手動入力
  GENERATED = 'generated', // API生成
  IMPORTED = 'imported',   // 一括インポート
  OXFORD = 'oxford'       // Oxford辞書
}

// New vocabulary interface for Supabase
export interface VocabularyWord {
  id: string;
  word: string;
  word_japanese?: string;
  phonetic?: string;
  cefr: string;
  category: string;
  
  // Primary definition (for backward compatibility)
  partOfSpeech: string;
  definition: string;
  definitionJa?: string;
  definition_ja?: string;
  example?: string;
  exampleJa?: string;
  example_ja?: string;
  
  // Audio compatibility
  audioUrl?: string;
  audio_url?: string;
  audio?: Array<{
    id: string;
    accent: 'us' | 'uk';
    url?: string;
  }>;
  
  // Legacy fields
  difficulty: string;
  
  // Extended data from new schema
  allMeanings?: Array<{
    id: string;
    part_of_speech: string;
    definition: string;
    definition_japanese?: string;
    order_index: number;
    example?: {
      id: string;
      english: string;
      japanese: string;
    } | null;
  }>;
  
  // Word family
  wordFamily?: Array<{
    id: string;
    relation_type: string;
    word_form: string;
  }>;
  
  // Collocations
  collocations?: Array<{
    id: string;
    type: string;
    value: string;
  }>;
  
  // Learning notes
  learningNote?: string;
  
  // Tags
  tags?: VocabularyTag[];
  
  // Administrative fields
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

// Separate meanings interface
export interface VocabularyMeaning {
  id: string;
  vocabularyId: string;
  partOfSpeech: string;
  definition: string;
  definitionJa?: string;
  example?: string;
  exampleJa?: string;
  orderIndex: number;
  createdAt: string;
}

// Legacy interface for backward compatibility
export interface LegacyVocabularyWord {
  id: string;
  word: string;
  phonetic?: string;
  audioUrl?: string;
  partOfSpeech: string;
  definition: string;
  definitionJa?: string;
  example?: string;
  exampleJa?: string;
  synonyms: string[];
  antonyms: string[];
  allMeanings: {
    partOfSpeech: string;
    definitions: {
      definition: string;
      definitionJa?: string;
      example?: string;
      exampleJa?: string;
    }[];
  }[];
  difficulty: 'easy' | 'medium' | 'basic';
  category: string;
}

// Helper types
export type VocabularyCategoryKey = keyof typeof VocabularyCategory;
export type CEFRLevelKey = keyof typeof CEFRLevel;

// Category display names in Japanese
export const CategoryDisplayNames: Record<VocabularyCategory, string> = {
  [VocabularyCategory.BASIC]: '基礎語彙',
  [VocabularyCategory.ACTIONS]: '動作・行為',
  [VocabularyCategory.EMOTIONS]: '感情・心理',
  [VocabularyCategory.DESCRIPTIONS]: '形容・特徴',
  [VocabularyCategory.TIME_SPACE]: '時間・空間',
  [VocabularyCategory.PEOPLE]: '人物・職業',
  [VocabularyCategory.THINGS]: '物・道具',
  [VocabularyCategory.NATURE]: '自然・天候',
  [VocabularyCategory.FOOD]: '食物・飲料',
  [VocabularyCategory.HOME]: '家庭・生活',
  [VocabularyCategory.WORK]: '仕事・学習',
  [VocabularyCategory.SOCIETY]: '社会・文化'
};

// CEFR level display names in Japanese
export const CEFRDisplayNames: Record<CEFRLevel, string> = {
  [CEFRLevel.A1]: '初級前半 (A1)',
  [CEFRLevel.A2]: '初級後半 (A2)',
  [CEFRLevel.B1]: '中級前半 (B1)',
  [CEFRLevel.B2]: '中級後半 (B2)',
  [CEFRLevel.C1]: '上級前半 (C1)',
  [CEFRLevel.C2]: '上級後半 (C2)'
};

// Conversion utilities
export function legacyToNewVocabulary(legacy: LegacyVocabularyWord): VocabularyWord {
  // Convert legacy difficulty to CEFR
  const difficultyMap: Record<string, CEFRLevel> = {
    'easy': CEFRLevel.A1,
    'basic': CEFRLevel.A2,
    'medium': CEFRLevel.B1
  };
  
  // Convert legacy category to new enum
  const categoryMap: Record<string, VocabularyCategory> = {
    'basic': VocabularyCategory.BASIC,
    'actions': VocabularyCategory.ACTIONS,
    'emotions': VocabularyCategory.EMOTIONS,
    'descriptions': VocabularyCategory.DESCRIPTIONS,
    'time': VocabularyCategory.TIME_SPACE,
    'things': VocabularyCategory.THINGS,
    'people': VocabularyCategory.PEOPLE,
    'generated': VocabularyCategory.BASIC,
    'general': VocabularyCategory.BASIC
  };
  
  return {
    id: legacy.id,
    word: legacy.word,
    phonetic: legacy.phonetic,
    audioUrl: legacy.audioUrl,
    partOfSpeech: legacy.partOfSpeech,
    definition: legacy.definition,
    definitionJa: legacy.definitionJa,
    example: legacy.example,
    exampleJa: legacy.exampleJa,
    category: categoryMap[legacy.category] || VocabularyCategory.BASIC,
    difficulty: difficultyMap[legacy.difficulty] || CEFRLevel.A2,
    syllableCount: 1, // Will be calculated
    wordLength: legacy.word.length,
    source: VocabularySource.GENERATED,
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    synonyms: legacy.synonyms,
    antonyms: legacy.antonyms,
    tags: [], // Tags will be assigned during migration
    metadata: {}, // Additional metadata
    allMeanings: legacy.allMeanings.flatMap((meaning, meaningIndex) => 
      meaning.definitions.map((def, defIndex) => ({
        id: `${legacy.id}-${meaningIndex}-${defIndex}`,
        vocabularyId: legacy.id,
        partOfSpeech: meaning.partOfSpeech,
        definition: def.definition,
        definitionJa: def.definitionJa,
        example: def.example,
        exampleJa: def.exampleJa,
        orderIndex: meaningIndex * 100 + defIndex, // Ensure unique ordering
        createdAt: new Date().toISOString()
      }))
    )
  };
}