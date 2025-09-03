import { getGeminiClient } from '@/lib/gemini/client'
import { VOCABULARY_PROMPTS } from '@/lib/gemini/prompts'
import {
  validateVocabularyBase,
  validateMeanings,
  validateExamples,
  validateSynonymsAntonyms,
  validateCollocations,
  validateLearningNote,
  type VocabularyBase,
  type Meanings,
  type Examples,
  type SynonymsAntonyms,
  type Collocations,
  type LearningNote,
  type CompleteVocabularyData
} from './validator'

export interface GenerationProgress {
  stage: string
  completed: boolean
  data?: any
  error?: string
}

export interface GenerationResult {
  success: boolean
  data?: CompleteVocabularyData
  progress: GenerationProgress[]
  error?: string
  totalTimeMs: number
}

export class VocabularyGenerator {
  private geminiClient = getGeminiClient()
  private progress: GenerationProgress[] = []

  // 段階的生成のメインメソッド
  async generate(word: string): Promise<GenerationResult> {
    const startTime = Date.now()
    this.progress = []

    try {
      // Stage 1: 基本情報生成（Flash）
      const vocabularyBase = await this.generateVocabularyBase(word)
      if (!vocabularyBase) {
        throw new Error('基本情報の生成に失敗しました')
      }

      // Stage 2: 意味・品詞生成（Pro）
      const meanings = await this.generateMeanings(word)
      if (!meanings || meanings.length === 0) {
        throw new Error('意味情報の生成に失敗しました')
      }

      // Stage 3: 例文生成（Pro）
      const examples = await this.generateExamples(word, meanings)
      if (!examples) {
        throw new Error('例文の生成に失敗しました')
      }

      // Stage 4: 類義語・対義語生成（Flash）
      const synonymsAntonyms = await this.generateSynonymsAntonyms(word)
      if (!synonymsAntonyms) {
        throw new Error('類義語・対義語の生成に失敗しました')
      }

      // Stage 5: コロケーション生成（Pro）
      const collocations = await this.generateCollocations(word, meanings[0].part_of_speech)
      if (!collocations) {
        throw new Error('コロケーションの生成に失敗しました')
      }

      // Stage 6: 学習ノート生成（Flash）
      const learningNote = await this.generateLearningNote(word, meanings)
      if (!learningNote) {
        throw new Error('学習ノートの生成に失敗しました')
      }

      // 完全なデータを構築
      const completeData: CompleteVocabularyData = {
        base: vocabularyBase,
        meanings,
        examples,
        synonymsAntonyms,
        collocations,
        learningNote
      }

      return {
        success: true,
        data: completeData,
        progress: this.progress,
        totalTimeMs: Date.now() - startTime
      }
    } catch (error) {
      return {
        success: false,
        progress: this.progress,
        error: error instanceof Error ? error.message : '不明なエラーが発生しました',
        totalTimeMs: Date.now() - startTime
      }
    }
  }

  // 1. 基本情報生成（Flash使用）
  private async generateVocabularyBase(word: string): Promise<VocabularyBase | null> {
    const stage = '基本情報生成'
    try {
      const prompt = VOCABULARY_PROMPTS.vocabularyBase(word)
      const result = await this.geminiClient.generateJSON<any>('flash', prompt)
      
      if (!result) {
        throw new Error('AIからの応答がありません')
      }

      const validated = validateVocabularyBase(result)
      
      this.progress.push({
        stage,
        completed: true,
        data: validated
      })

      return validated
    } catch (error) {
      this.progress.push({
        stage,
        completed: false,
        error: error instanceof Error ? error.message : '生成エラー'
      })
      return null
    }
  }

  // 2. 意味・品詞生成（Pro使用）
  private async generateMeanings(word: string): Promise<Meanings | null> {
    const stage = '意味・品詞生成'
    try {
      const prompt = VOCABULARY_PROMPTS.meanings(word)
      const result = await this.geminiClient.generateJSON<any[]>('pro', prompt)
      
      if (!result) {
        throw new Error('AIからの応答がありません')
      }

      const validated = validateMeanings(result)
      
      this.progress.push({
        stage,
        completed: true,
        data: validated
      })

      return validated
    } catch (error) {
      this.progress.push({
        stage,
        completed: false,
        error: error instanceof Error ? error.message : '生成エラー'
      })
      return null
    }
  }

  // 3. 例文生成（Pro使用）
  private async generateExamples(word: string, meanings: Meanings): Promise<Examples | null> {
    const stage = '例文生成'
    try {
      const prompt = VOCABULARY_PROMPTS.examples(word, meanings)
      const result = await this.geminiClient.generateJSON<any[]>('pro', prompt)
      
      if (!result) {
        throw new Error('AIからの応答がありません')
      }

      const validated = validateExamples(result)
      
      this.progress.push({
        stage,
        completed: true,
        data: validated
      })

      return validated
    } catch (error) {
      this.progress.push({
        stage,
        completed: false,
        error: error instanceof Error ? error.message : '生成エラー'
      })
      return null
    }
  }

  // 4. 類義語・対義語生成（Flash使用）
  private async generateSynonymsAntonyms(word: string): Promise<SynonymsAntonyms | null> {
    const stage = '類義語・対義語生成'
    try {
      const prompt = VOCABULARY_PROMPTS.synonymsAntonyms(word)
      const result = await this.geminiClient.generateJSON<any>('flash', prompt)
      
      if (!result) {
        throw new Error('AIからの応答がありません')
      }

      const validated = validateSynonymsAntonyms(result)
      
      this.progress.push({
        stage,
        completed: true,
        data: validated
      })

      return validated
    } catch (error) {
      this.progress.push({
        stage,
        completed: false,
        error: error instanceof Error ? error.message : '生成エラー'
      })
      return null
    }
  }

  // 5. コロケーション生成（Pro使用）
  private async generateCollocations(word: string, partOfSpeech: string): Promise<Collocations | null> {
    const stage = 'コロケーション生成'
    try {
      const prompt = VOCABULARY_PROMPTS.collocations(word, partOfSpeech)
      const result = await this.geminiClient.generateJSON<any[]>('pro', prompt)
      
      if (!result) {
        throw new Error('AIからの応答がありません')
      }

      const validated = validateCollocations(result)
      
      this.progress.push({
        stage,
        completed: true,
        data: validated
      })

      return validated
    } catch (error) {
      this.progress.push({
        stage,
        completed: false,
        error: error instanceof Error ? error.message : '生成エラー'
      })
      return null
    }
  }

  // 6. 学習ノート生成（Flash使用）
  private async generateLearningNote(word: string, meanings: Meanings): Promise<LearningNote | null> {
    const stage = '学習ノート生成'
    try {
      const prompt = VOCABULARY_PROMPTS.learningNotes(word, meanings)
      const result = await this.geminiClient.generateJSON<any>('flash', prompt)
      
      if (!result) {
        throw new Error('AIからの応答がありません')
      }

      const validated = validateLearningNote(result)
      
      this.progress.push({
        stage,
        completed: true,
        data: validated
      })

      return validated
    } catch (error) {
      this.progress.push({
        stage,
        completed: false,
        error: error instanceof Error ? error.message : '生成エラー'
      })
      return null
    }
  }

  // 進捗状況を取得
  getProgress(): GenerationProgress[] {
    return this.progress
  }
}