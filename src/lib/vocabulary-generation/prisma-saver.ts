import { prisma } from '@/lib/prisma'
import { GeneratedWord } from './schemas'

export async function saveGeneratedWords(words: GeneratedWord[]) {
  const results: { word: string; id?: string; error?: string }[] = []
  for (const item of words) {
    try {
      // Upsert base word
      const word = await prisma.vocabularyWord.upsert({
        where: { word: item.word },
        update: {
          word_japanese: item.word_japanese || item.word_japanese === '' ? (item.word_japanese || '') : undefined,
          phonetic: item.phonetic || null,
          cefr: item.cefr,
          primary_category: item.primary_category,
          is_active: true,
        },
        create: {
          word: item.word,
          word_japanese: item.word_japanese || '',
          phonetic: item.phonetic || null,
          cefr: item.cefr,
          primary_category: item.primary_category,
          is_active: true,
        },
      })

      // Clear existing meanings/examples for simplicity on re-generation
      await prisma.vocabularyMeaning.deleteMany({ where: { vocabulary_id: word.id } })

      for (const [idx, m] of item.meanings.entries()) {
        const meaning = await prisma.vocabularyMeaning.create({
          data: {
            vocabulary_id: word.id,
            part_of_speech: m.part_of_speech,
            definition: m.definition,
            definition_japanese: m.definition_japanese || null,
            order_index: m.order_index ?? idx,
          },
        })
        if (m.example?.english) {
          await prisma.vocabularyExample.create({
            data: {
              meaning_id: meaning.id,
              english: m.example.english,
              japanese: m.example.japanese || '',
            },
          })
        }
      }

      // Tagsは後付けポリシーのため何もしない

      results.push({ word: item.word, id: word.id })
    } catch (e: any) {
      results.push({ word: item.word, error: e?.message || 'failed' })
    }
  }
  return results
}

