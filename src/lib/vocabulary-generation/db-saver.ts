import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import type { CompleteVocabularyData } from './validator'
import { isNGSLWord } from './ngsl-checker'

export interface SaveResult {
  success: boolean
  vocabularyId?: string
  error?: string
  details?: {
    vocabularyInserted: boolean
    meaningsInserted: number
    examplesInserted: number
    synonymsInserted: number
    antonymsInserted: number
    collocationsInserted: number
    learningNoteInserted: boolean
    ngslTagAdded: boolean
  }
}

export class VocabularyDBSaver {
  private supabase: any
  
  constructor() {
    const cookieStore = cookies()
    this.supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value
          },
        },
      }
    )
  }

  // メイン保存メソッド（トランザクション的な処理）
  async save(data: CompleteVocabularyData): Promise<SaveResult> {
    const details = {
      vocabularyInserted: false,
      meaningsInserted: 0,
      examplesInserted: 0,
      synonymsInserted: 0,
      antonymsInserted: 0,
      collocationsInserted: 0,
      learningNoteInserted: false,
      ngslTagAdded: false
    }

    try {
      // 1. 既存チェック
      const { data: existingWord } = await this.supabase
        .from('vocabulary')
        .select('id')
        .eq('word', data.base.word)
        .single()

      if (existingWord) {
        return {
          success: false,
          error: `単語「${data.base.word}」は既に登録されています`,
          details
        }
      }

      // 2. vocabulary テーブルに挿入
      const { data: vocabData, error: vocabError } = await this.supabase
        .from('vocabulary')
        .insert({
          word: data.base.word,
          word_japanese: data.base.word_japanese,
          phonetic: data.base.phonetic || null,
          cefr: data.base.cefr,
          primary_category: data.base.primary_category,
          is_active: true
        })
        .select()
        .single()

      if (vocabError) {
        throw new Error(`Vocabulary insert error: ${vocabError.message}`)
      }

      const vocabularyId = vocabData.id
      details.vocabularyInserted = true

      // 3. meanings と examples を挿入
      for (const meaning of data.meanings) {
        const { data: meaningData, error: meaningError } = await this.supabase
          .from('vocabulary_meanings')
          .insert({
            vocabulary_id: vocabularyId,
            part_of_speech: meaning.part_of_speech,
            definition: meaning.definition,
            definition_japanese: meaning.definition_japanese,
            order_index: meaning.order_index
          })
          .select()
          .single()

        if (meaningError) {
          console.error('Meaning insert error:', meaningError)
          continue
        }

        details.meaningsInserted++

        // 対応する例文を挿入
        const example = data.examples.find(ex => ex.meaning_index === meaning.order_index)
        if (example && meaningData) {
          const { error: exampleError } = await this.supabase
            .from('vocabulary_examples')
            .insert({
              meaning_id: meaningData.id,
              english: example.english,
              japanese: example.japanese
            })

          if (!exampleError) {
            details.examplesInserted++
          }
        }
      }

      // 4. synonyms を挿入
      for (const synonym of data.synonymsAntonyms.synonyms) {
        const { error } = await this.supabase
          .from('vocabulary_synonyms')
          .insert({
            vocabulary_id: vocabularyId,
            synonym: synonym
          })

        if (!error) {
          details.synonymsInserted++
        }
      }

      // 5. antonyms を挿入
      for (const antonym of data.synonymsAntonyms.antonyms) {
        const { error } = await this.supabase
          .from('vocabulary_antonyms')
          .insert({
            vocabulary_id: vocabularyId,
            antonym: antonym
          })

        if (!error) {
          details.antonymsInserted++
        }
      }

      // 6. collocations を挿入
      for (const collocation of data.collocations) {
        const { error } = await this.supabase
          .from('vocabulary_collocations')
          .insert({
            vocabulary_id: vocabularyId,
            type: collocation.type,
            value: collocation.value
          })

        if (!error) {
          details.collocationsInserted++
        }
      }

      // 7. learning_notes を挿入
      const { error: noteError } = await this.supabase
        .from('vocabulary_learning_notes')
        .insert({
          vocabulary_id: vocabularyId,
          note: data.learningNote.note
        })

      if (!noteError) {
        details.learningNoteInserted = true
      }

      // 8. NGSL タグ付与
      if (await isNGSLWord(data.base.word)) {
        // NGSL タグを取得
        const { data: ngslTag } = await this.supabase
          .from('vocabulary_tags')
          .select('id')
          .eq('name', '必須単語2800')
          .single()

        if (ngslTag) {
          const { error: tagError } = await this.supabase
            .from('vocabulary_tag_relations')
            .insert({
              vocabulary_id: vocabularyId,
              tag_id: ngslTag.id
            })

          if (!tagError) {
            details.ngslTagAdded = true
          }
        } else {
          // タグが存在しない場合は作成
          const { data: newTag, error: createTagError } = await this.supabase
            .from('vocabulary_tags')
            .insert({
              name: '必須単語2800',
              description: 'NGSL (New General Service List) 2800 essential words',
              color: '#EF4444',
              is_system: true
            })
            .select()
            .single()

          if (newTag && !createTagError) {
            const { error: tagError } = await this.supabase
              .from('vocabulary_tag_relations')
              .insert({
                vocabulary_id: vocabularyId,
                tag_id: newTag.id
              })

            if (!tagError) {
              details.ngslTagAdded = true
            }
          }
        }
      }

      return {
        success: true,
        vocabularyId,
        details
      }

    } catch (error) {
      console.error('Save error:', error)
      
      // エラーが発生した場合、部分的に挿入されたデータをクリーンアップ
      if (details.vocabularyInserted) {
        await this.cleanup(data.base.word)
      }

      return {
        success: false,
        error: error instanceof Error ? error.message : '保存中にエラーが発生しました',
        details
      }
    }
  }

  // エラー時のクリーンアップ
  private async cleanup(word: string) {
    try {
      const { data: vocab } = await this.supabase
        .from('vocabulary')
        .select('id')
        .eq('word', word)
        .single()

      if (vocab) {
        // カスケード削除により関連データも削除される
        await this.supabase
          .from('vocabulary')
          .delete()
          .eq('id', vocab.id)
      }
    } catch (error) {
      console.error('Cleanup error:', error)
    }
  }

  // 完全なデータを取得（保存後の確認用）
  async getCompleteVocabularyData(vocabularyId: string) {
    const { data, error } = await this.supabase
      .from('vocabulary')
      .select(`
        *,
        vocabulary_meanings (
          *,
          vocabulary_examples (*)
        ),
        vocabulary_synonyms (*),
        vocabulary_antonyms (*),
        vocabulary_collocations (*),
        vocabulary_learning_notes (*),
        vocabulary_tag_relations (
          vocabulary_tags (*)
        )
      `)
      .eq('id', vocabularyId)
      .single()

    if (error) {
      console.error('Error fetching complete data:', error)
      return null
    }

    return data
  }
}