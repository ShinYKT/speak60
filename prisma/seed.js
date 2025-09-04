// CommonJS seed script for Prisma
const { PrismaClient } = require('@prisma/client')
const fs = require('fs')
const path = require('path')

const prisma = new PrismaClient()

async function main() {
  const count = await prisma.phrase.count()
  if (count === 0) {
    const jsonPath = path.join(process.cwd(), 'data', 'phrases-365-complete.json')
    if (fs.existsSync(jsonPath)) {
      const raw = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'))
      const list = Array.isArray(raw) ? raw : Array.isArray(raw.phrases) ? raw.phrases : []
      if (list.length > 0) {
        for (const p of list) {
          await prisma.phrase.create({
            data: {
              id: p.id,
              dayIndex: p.dayIndex,
              text: p.text,
              japanese: p.japanese || p.jp || '',
              pronunciation: p.pronunciation || null,
              tips: p.tips || null,
              category: p.category || null,
              difficulty: p.difficulty || null,
              level: p.level || null,
              theme: p.theme || null,
              voice: p.voice || null,
              audioUrl: p.audioUrl || null,
              wordCount: p.wordCount || null,
              estimatedDuration: p.estimatedDuration || null,
            },
          })
        }
        console.log(`Seeded ${list.length} phrases`)
      }
    }
  } else {
    console.log(`Phrases already exist (${count}), skip seeding`)
  }

  // Seed minimal vocabulary demo items if table empty
  const vcount = await prisma.vocabularyWord.count()
  if (vcount === 0) {
    const v1 = await prisma.vocabularyWord.create({
      data: { word: 'apple', word_japanese: 'りんご', phonetic: 'ˈæp.əl', cefr: 'A1', primary_category: 'food' },
    })
    const m1 = await prisma.vocabularyMeaning.create({
      data: { vocabulary_id: v1.id, part_of_speech: 'noun', definition: 'a round fruit with red or green skin', definition_japanese: '赤または緑の皮を持つ丸い果物', order_index: 0 },
    })
    await prisma.vocabularyExample.create({ data: { meaning_id: m1.id, english: 'I ate an apple.', japanese: '私はりんごを食べました。' } })

    const v2 = await prisma.vocabularyWord.create({
      data: { word: 'study', word_japanese: '勉強する', phonetic: 'ˈstʌd.i', cefr: 'A1', primary_category: 'learning' },
    })
    const m2 = await prisma.vocabularyMeaning.create({
      data: { vocabulary_id: v2.id, part_of_speech: 'verb', definition: 'to learn about a subject', definition_japanese: 'ある科目について学ぶ', order_index: 0 },
    })
    await prisma.vocabularyExample.create({ data: { meaning_id: m2.id, english: 'She studies English every day.', japanese: '彼女は毎日英語を勉強します。' } })

    console.log('Seeded demo vocabulary words (2)')
  }
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
